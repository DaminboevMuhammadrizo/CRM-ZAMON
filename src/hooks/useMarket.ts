import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type {
  DistributionConfig,
  DistributionStrategy,
  FacebookAccount,
  FacebookForm,
  Product,
  SheetConfig,
  SmsLog,
  SmsTemplate,
} from '@/types'

/** Imports and mass sending go through every lead one by one. */
const LONG_TIMEOUT = 120_000

function useAppMutation<T, R>(keys: string[], mutationFn: (values: T) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
}

/* Facebook and Instagram */

export function useFacebookStatus(enabled = true) {
  return useQuery({
    queryKey: ['facebook', 'status'],
    queryFn: () => api.get<{ connected: boolean; accounts: FacebookAccount[] }>('/facebook/integration/status'),
    enabled,
  })
}

// Registered in the Facebook app, so it stays the same wherever this site runs.
const FACEBOOK_REDIRECT = 'https://backend.prohome.uz/api/v1/facebook/oauth/callback'

export const getFacebookSignInUrl = async () =>
  (await api.get<{ authUrl: string }>('/facebook/oauth/url', { redirectUri: FACEBOOK_REDIRECT })).authUrl

export const useSyncFacebookPages = () =>
  useAppMutation<void, unknown>(['facebook'], () => api.post('/facebook/pages/sync'))

export const useConnectFacebookPage = () =>
  useAppMutation(['facebook'], ({ id }: { id: number }) => api.post(`/facebook/pages/${id}/subscribe`, { isActive: true }))

export const useDisconnectFacebook = () =>
  useAppMutation(['facebook'], ({ id }: { id: number }) => api.delete(`/facebook/integration/${id}`))

export function useFacebookForms(pageId: number) {
  return useQuery({
    queryKey: ['facebook', 'forms', pageId],
    queryFn: () => api.get<FacebookForm[]>(`/facebook/pages/${pageId}/forms`),
  })
}

export const useSaveFacebookMapping = () =>
  useAppMutation(
    ['facebook'],
    ({ pageId, formId, ...values }: { pageId: number; formId: string; projectId: number; fieldMapping: Record<string, string> }) =>
      api.post(`/facebook/pages/${pageId}/forms/${formId}/mapping`, { ...values, active: true })
  )

/* Google Sheets */

export function useSheets(projectId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ['sheets', projectId],
    queryFn: () => api.get<SheetConfig[]>(`/lead-sync/config/${projectId}`),
    enabled: enabled && projectId !== undefined,
  })
}

export const useConnectSheet = () =>
  useAppMutation(['sheets'], (values: { projectId: number; sheetUrl: string; sheetName: string }) =>
    api.post('/lead-sync/config', values)
  )

export const useToggleSheet = () =>
  useAppMutation(['sheets'], ({ id, projectId, isActive }: SheetConfig) =>
    api.patch('/lead-sync/config/toggle', { id, projectId, isActive })
  )

export const useDisconnectSheet = () =>
  useAppMutation(['sheets'], ({ id, projectId }: SheetConfig) => api.delete(`/lead-sync/config/${id}/${projectId}`))

export const useImportSheet = () =>
  useAppMutation(['leads', 'lead-statuses', 'dashboard', 'analytics'], ({ id, projectId }: SheetConfig) =>
    api.post<{ success: number; skipped: number; failed: number }>(
      '/lead-sync/import',
      { projectId, sheetConfigId: id },
      LONG_TIMEOUT
    )
  )

export const getSheetUrl = (sheetId: string) => `https://docs.google.com/spreadsheets/d/${sheetId}/edit`

export const useSheetScript = () =>
  useAppMutation([], async ({ projectId, sheetId, sheetName }: SheetConfig) => {
    const values = { projectId, sheetName, sheetUrl: getSheetUrl(sheetId) }
    return (await api.post<{ data: { appsScriptCode: string; serviceAccountEmail: string } }>('/lead-sync/setup', values)).data
  })

/* Lead distribution */

export function useDistribution(projectId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ['distribution', projectId],
    queryFn: async () => {
      const { data } = await api.get<{ data: DistributionConfig[] }>('/lead-distribution-config', { projectId, page: 1, limit: 1 })
      return data[0] ?? null
    },
    enabled: enabled && projectId !== undefined,
  })
}

interface DistributionValues {
  id?: number
  projectId: number
  isActive: boolean
  strategy: DistributionStrategy
  intervalLeads: number
  maxNewLeads: number
  participants: { userId: number; weight: number; isActive: boolean }[]
}

export const useSaveDistribution = () =>
  useAppMutation(['distribution'], async ({ id, projectId, participants, ...values }: DistributionValues) => {
    let configId = id
    if (configId === undefined) {
      const created = await api.post<{ id?: number; data?: { id: number } }>('/lead-distribution-config', { projectId, ...values })
      configId = created.data?.id ?? created.id
    } else {
      await api.patch(`/lead-distribution-config/${configId}`, values)
    }
    await api.post('/lead-distribution-participant/bulk-sync', { configId, participants })
  })

export const useRunDistribution = () =>
  useAppMutation(['leads', 'distribution'], ({ id }: { id: number }) =>
    api.post(`/lead-distribution-config/${id}/run`, undefined, LONG_TIMEOUT)
  )

/* Daily limit */

export function useDailyLimit(projectId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: ['lead-limit', projectId],
    queryFn: async () => (await api.get<{ data: { limit: number | null; count: number } }>('/lead-limit/daily', { projectId })).data,
    enabled: enabled && projectId !== undefined,
  })
}

export const useSaveLimit = () =>
  useAppMutation(['lead-limit', 'analytics'], (values: { projectId: number; limit: number }) => api.post('/lead-limit', values))

/* Mini-Shop */

export function useProducts() {
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useQuery({
    queryKey: ['products', companyId],
    // The endpoint is public and lists the products of every company.
    queryFn: async () => (await api.get<Product[]>('/product/all')).filter((product) => product.companyId === companyId),
  })
}

export const useSaveProduct = () =>
  useAppMutation(['products'], ({ id, form }: { id?: number; form: FormData }) =>
    id ? api.patch(`/product/${id}`, form) : api.post('/product', form)
  )

export const useDeleteProduct = () =>
  useAppMutation(['products'], ({ id }: { id: number }) => api.delete(`/product/${id}`))

/* SMS */

export function useSmsTemplates() {
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useQuery({
    queryKey: ['sms-templates', companyId],
    // Admins get the templates of every company, but can only use their own.
    queryFn: async () => (await api.get<SmsTemplate[]>('/sms-template')).filter((template) => template.companyId === companyId),
  })
}

export function useSaveSmsTemplate() {
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useAppMutation(['sms-templates'], ({ id, ...values }: { id?: number; name: string; content: string }) =>
    id ? api.patch(`/sms-template/${id}`, values) : api.post('/sms-template', { ...values, companyId })
  )
}

export const useDeleteSmsTemplate = () =>
  useAppMutation(['sms-templates'], ({ id }: { id: number }) => api.delete(`/sms-template/${id}`))

export function useSmsHistory(projectId: number | undefined) {
  return useQuery({
    queryKey: ['sms-history', projectId],
    queryFn: () => api.get<SmsLog[]>('/sms/history', { projectId, page: 1, limit: 100 }),
    enabled: projectId !== undefined,
  })
}

/** Without a stage the SMS goes to every lead of the project. */
export const useSendSms = () =>
  useAppMutation(['sms-history'], ({ projectId, templateId, statusId }: { projectId: number; templateId: number; statusId?: number }) =>
    api.post<{ data: { sent: number; failed: number } }>(
      '/sms/send',
      statusId ? { projectId, templateId, statusId } : { projectId, templateId, isAll: true },
      LONG_TIMEOUT
    )
  )
