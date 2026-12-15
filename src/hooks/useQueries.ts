import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import { Lead, Project, Contract, DashboardStats, PaginatedResponse, User } from '@/types'

export const queryKeys = {
  dashboard: ['dashboard'] as const,
  leads: (params?: object) => ['leads', params] as const,
  lead: (id: string) => ['leads', id] as const,
  projects: (params?: object) => ['projects', params] as const,
  project: (id: string) => ['projects', id] as const,
  contracts: (params?: object) => ['contracts', params] as const,
  contract: (id: string) => ['contracts', id] as const,
  users: (params?: object) => ['users', params] as const,
  user: (id: string) => ['users', id] as const,
}

export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: async () => {
      const { data } = await api.get<DashboardStats>('/dashboard/stats')
      return data
    },
  })
}

export function useLeads(params?: { page?: number; limit?: number; status?: string; search?: string }) {
  return useQuery({
    queryKey: queryKeys.leads(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Lead>>('/leads', { params })
      return data
    },
  })
}

export function useLead(id: string) {
  return useQuery({
    queryKey: queryKeys.lead(id),
    queryFn: async () => {
      const { data } = await api.get<Lead>(`/leads/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useCreateLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (lead: Partial<Lead>) => {
      const { data } = await api.post<Lead>('/leads', lead)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
    },
  })
}

export function useUpdateLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...lead }: Partial<Lead> & { id: string }) => {
      const { data } = await api.patch<Lead>(`/leads/${id}`, lead)
      return data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] })
      queryClient.invalidateQueries({ queryKey: ['leads', variables.id] })
    },
  })
}

export function useProjects(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.projects(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Project>>('/projects', { params })
      return data
    },
  })
}

export function useProject(id: string) {
  return useQuery({
    queryKey: queryKeys.project(id),
    queryFn: async () => {
      const { data } = await api.get<Project>(`/projects/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useContracts(params?: { page?: number; limit?: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.contracts(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Contract>>('/contracts', { params })
      return data
    },
  })
}

export function useContract(id: string) {
  return useQuery({
    queryKey: queryKeys.contract(id),
    queryFn: async () => {
      const { data } = await api.get<Contract>(`/contracts/${id}`)
      return data
    },
    enabled: !!id,
  })
}

export function useUsers(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: queryKeys.users(params),
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<User>>('/users', { params })
      return data
    },
  })
}

export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const { data } = await api.get<User>('/auth/me')
      return data
    },
  })
}