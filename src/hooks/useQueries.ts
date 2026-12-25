import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import type { LeadSearchParams } from '@/lib/leadFilters'
import { getRoleEndpoints, manageableRoles } from '@/lib/roles'
import { api } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import { useProjectStore } from '@/store/projectStore'
import type {
  BoardStage,
  Cashflow,
  Lead,
  LeadCardData,
  LeadDetail,
  LeadMood,
  LeadSource,
  LeadStatistics,
  LeadStatus,
  PaginatedResponse,
  Period,
  Project,
  Task,
  TaskStatus,
  User,
  UserRole,
} from '@/types'

interface ListParams {
  page: number
  limit: number
  search?: string
  /** Value of the filter next to the search box; its meaning depends on the list. */
  filter?: string
}

function toPage<T>(data: T[], { total, page, limit }: { total: number; page: number; limit: number }) {
  return { data, meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) } }
}

/* Projects */

export function useProjects(params: ListParams) {
  // Admins see every company here; the rest of the app is limited to their own.
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useQuery({
    queryKey: ['projects', companyId, params],
    queryFn: async () => {
      const { page, limit, search } = params
      const result = await api.get<{ data: Project[]; total: number; page: number; limit: number }>('/projects/table', {
        page,
        limit,
        search,
        companyId,
        status: true,
      })
      return toPage(result.data, result)
    },
    placeholderData: keepPreviousData,
  })
}

const ALL_PROJECTS: ListParams = { page: 1, limit: 200 }

/** The project everything on screen belongs to: the picked one, or the newest if that is gone. */
export function useCurrentProject() {
  const query = useProjects(ALL_PROJECTS)
  const pickedId = useProjectStore((state) => state.projectId)
  const projects = query.data?.data ?? []
  const project = projects.find((item) => item.id === pickedId) ?? projects[0]
  return { projects, project, projectId: project?.id, isPending: query.isPending, error: query.error, refetch: query.refetch }
}

export function useSaveProject() {
  const queryClient = useQueryClient()
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: { name: string; address: string } }) =>
      id ? api.patch(`/projects/${id}`, values) : api.post('/projects', { ...values, companyId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (project: { id: number }) => api.delete(`/projects/${project.id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })
}

/* Leads */

/** The most the search endpoint returns at once. */
const SEARCH_PAGE = 50

interface SearchPage {
  leads: Lead[]
  meta: PaginatedResponse<Lead>['meta']
}

export function useLeadSearch(projectId: number, params: LeadSearchParams, enabled: boolean) {
  const user = useAuthStore((state) => state.user)
  // The server only lets sales managers open and edit their own leads, so list just those.
  const ownId = user?.role === 'SALESMANAGER' ? user.id : undefined
  return useInfiniteQuery({
    queryKey: ['leads', 'search', projectId, ownId, params],
    queryFn: ({ pageParam }) =>
      api.get<SearchPage>('/leeds/all/search', {
        ...params,
        ...(ownId && { assignedUserId: ownId }),
        projectId,
        page: pageParam,
        limit: SEARCH_PAGE,
      }),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) => (meta.page < meta.totalPages ? meta.page + 1 : undefined),
    enabled,
    // Never show another project's leads while the new ones load.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === projectId ? previous : undefined),
  })
}

const BOARD_PAGE = 20

/** The whole pipeline in one request; the server allows an office only 200 requests a minute. */
export function useLeadBoard(projectId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['leads', 'board', projectId],
    queryFn: async (): Promise<BoardStage[]> => {
      const { data } = await api.get<{
        data: {
          statusId: number
          statusName: string
          color: string | null
          type: LeadStatus['type']
          total: number
          leads: LeadCardData[]
        }[]
      }>('/leeds/board', { projectId, limit: BOARD_PAGE })
      return data.map((stage) => ({
        status: { id: stage.statusId, name: stage.statusName, color: stage.color, type: stage.type },
        total: stage.total,
        leads: stage.leads,
      }))
    },
    enabled: enabled && projectId !== undefined,
    staleTime: 60_000,
    // Colleagues move leads too.
    refetchOnWindowFocus: true,
  })
}

/** Adds the next leads of one stage to the board. */
export function useLoadMoreLeads(projectId: number | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ status, leads }: BoardStage) =>
      api.get<{ data: LeadCardData[]; meta: { total: number } }>(`/leeds/by/${status.id}`, {
        page: Math.floor(leads.length / BOARD_PAGE) + 1,
        limit: BOARD_PAGE,
      }),
    onSuccess: ({ data, meta }, { status }) =>
      queryClient.setQueryData<BoardStage[]>(['leads', 'board', projectId], (board) =>
        board?.map((stage) => {
          if (stage.status.id !== status.id) return stage
          const known = new Set(stage.leads.map((lead) => lead.id))
          return { ...stage, total: meta.total, leads: [...stage.leads, ...data.filter((lead) => !known.has(lead.id))] }
        })
      ),
  })
}

export function useLead(id: number) {
  return useQuery({
    queryKey: ['leads', 'detail', id],
    queryFn: () => api.get<LeadDetail>(`/leeds/${id}`),
    staleTime: 30_000,
  })
}

export function useLeadStatuses(projectId: number | undefined) {
  return useQuery({
    queryKey: ['lead-statuses', projectId],
    queryFn: async () => (await api.get<{ statuses: LeadStatus[] }>(`/status/all/${projectId}`)).statuses,
    enabled: projectId !== undefined,
  })
}

/** `null` clears a field; leaving it out keeps the saved value. */
export interface LeadValues {
  firstName?: string
  lastName?: string | null
  phone?: string
  extraPhone?: string | null
  adress?: string | null
  budjet?: number
  leadSourceId?: number
  assignedUserId?: number
  moodId?: number | null
  /** The server ignores an empty date, so a birth date can be changed but not removed. */
  birthDate?: string
  otherDetails?: Record<string, unknown>
  tag?: string[]
}

export function useCreateLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: LeadValues & { projectId: number; statusId?: number }) => api.post<Lead>('/leeds', values),
    onSuccess: async (lead, { projectId }) => {
      const boardKey = ['leads', 'board', projectId]
      await queryClient.cancelQueries({ queryKey: boardKey })
      // The server lists oldest first, so in a long stage a new lead would be out of sight. Show it on top.
      queryClient.setQueryData<BoardStage[]>(boardKey, (board) =>
        board?.map((stage) =>
          stage.status.id === lead.statusId
            ? { ...stage, total: stage.total + 1, leads: [{ ...lead, taskRemainingDays: null }, ...stage.leads] }
            : stage
        )
      )
      queryClient.invalidateQueries({ queryKey: ['leads', 'search'] })
      queryClient.invalidateQueries({ queryKey: ['lead-statuses'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

export function useUpdateLead(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (values: LeadValues) =>
      api.patch<Omit<LeadDetail, 'description' | 'tasks' | 'saleContracts'>>(`/leeds/${id}`, values),
    onSuccess: async (saved) => {
      const detailKey = ['leads', 'detail', id]
      await queryClient.cancelQueries({ queryKey: detailKey })
      queryClient.setQueryData<LeadDetail>(detailKey, (lead) => lead && { ...lead, ...saved })
      for (const key of ['leads', 'lead-statuses', 'dashboard']) queryClient.invalidateQueries({ queryKey: [key] })
    },
  })
}

export function useDeleteLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (lead: { id: number }) => api.delete(`/leeds/${lead.id}`),
    // The lead's own page may still be open; asking the server for it again would only fail.
    onSuccess: () =>
      [['leads', 'board'], ['leads', 'search'], ['lead-statuses'], ['dashboard'], ['tasks']].forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey })
      ),
  })
}

function moveOnBoard(board: BoardStage[], id: number, statusId: number): BoardStage[] {
  const lead = board.flatMap((stage) => stage.leads).find((item) => item.id === id)
  if (!lead) return board
  return board.map((stage) => {
    const had = stage.leads.some((item) => item.id === id)
    if (stage.status.id === statusId) {
      return had ? stage : { ...stage, total: stage.total + 1, leads: [lead, ...stage.leads] }
    }
    return had ? { ...stage, total: stage.total - 1, leads: stage.leads.filter((item) => item.id !== id) } : stage
  })
}

/** Moves a lead to another stage right away and puts it back if the server refuses. */
export function useMoveLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: LeadStatus }) =>
      api.patch(`/leeds/status/${id}`, undefined, { statusId: status.id }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['leads'] })
      const previous = queryClient.getQueriesData({ queryKey: ['leads'] })
      const change = { status, statusId: status.id }
      queryClient.setQueriesData<BoardStage[]>(
        { queryKey: ['leads', 'board'] },
        (board) => board && moveOnBoard(board, id, status.id)
      )
      queryClient.setQueriesData<InfiniteData<SearchPage>>(
        { queryKey: ['leads', 'search'] },
        (list) =>
          list && {
            ...list,
            pages: list.pages.map((page) => ({
              ...page,
              leads: page.leads.map((lead) => (lead.id === id ? { ...lead, ...change } : lead)),
            })),
          }
      )
      queryClient.setQueryData<LeadDetail>(['leads', 'detail', id], (lead) => lead && { ...lead, ...change })
      return { previous }
    },
    onError: (_error, _variables, context) => {
      context?.previous.forEach(([key, value]) => queryClient.setQueryData(key, value))
      queryClient.invalidateQueries({ queryKey: ['leads'] })
    },
    onSuccess: () => {
      // The board is already right; only the sums and unopened lists need the server.
      queryClient.invalidateQueries({ queryKey: ['leads'], refetchType: 'none' })
      queryClient.invalidateQueries({ queryKey: ['lead-statuses'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}

/* Pipeline stages */

function useStageMutation<T>(mutationFn: (values: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(['lead-statuses', 'leads'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
}

/** `after` is the stage the new one follows; 0 puts it last. */
export const useCreateStage = () =>
  useStageMutation((values: { projectId: number; name: string; color: string; after: number }) =>
    api.post('/status', values)
  )

export const useUpdateStage = () =>
  useStageMutation(({ id, ...values }: { id: number; name: string; color: string }) => api.patch(`/status/${id}`, values))

export const useReorderStages = () =>
  useStageMutation((values: { projectId: number; statusId: number; after: number }) =>
    api.patch('/status/update/order', values)
  )

export const useDeleteStage = () => useStageMutation(({ id }: { id: number }) => api.delete(`/status/${id}`))

/* Notes and tasks */

function useLeadActivityMutation<T>(mutationFn: (values: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(['leads', 'tasks', 'dashboard'].map((key) => queryClient.invalidateQueries({ queryKey: [key] }))),
  })
}

export const useAddNote = () =>
  useLeadActivityMutation((values: { projectId: number; leadsId: number; text: string }) =>
    api.post('/Description', values)
  )

export const useDeleteNote = () => useLeadActivityMutation(({ id }: { id: number }) => api.delete(`/Description/${id}`))

export const useAddTask = () =>
  useLeadActivityMutation((values: { projectId: number; leadsId: number; description: string; date: string }) =>
    api.post('/tasks', values)
  )

export const useUpdateTask = () =>
  useLeadActivityMutation(
    ({ id, ...values }: { id: number; status?: TaskStatus; result?: string; taskDate?: string }) =>
      api.patch(`/tasks/${id}`, values)
  )

export const useDeleteTask = () => useLeadActivityMutation(({ id }: { id: number }) => api.delete(`/tasks/${id}`))

/** Every task of the project that is still to be done, soonest first. */
export function useOpenTasks(projectId: number | undefined) {
  return useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => api.get<Task[]>(`/tasks/${projectId}`, { status: 'STARTED' }),
    enabled: projectId !== undefined,
    staleTime: 60_000,
  })
}

/* Lead sources */

export function useLeadSources(projectId: number | undefined) {
  return useQuery({
    queryKey: ['lead-sources', projectId],
    queryFn: () => api.get<LeadSource[]>(`/lead-source/${projectId}`),
    enabled: projectId !== undefined,
  })
}

export function useSaveLeadSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, projectId, name }: { id?: number; projectId: number; name: string }) =>
      id ? api.patch(`/lead-source/${id}`, { name }) : api.post('/lead-source', { name, projectId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lead-sources'] }),
  })
}

/**
 * There is deliberately no delete: on the server, deleting a source also deletes
 * every lead that came from it. Turning it off hides it from the lead form instead.
 */
export function useToggleLeadSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.patch(`/lead-source/${id}/toggle`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['lead-sources'] }),
  })
}

/* Moods and visitors: labels of the whole company, used to filter leads */

export function useLeadMoods() {
  return useQuery({ queryKey: ['lead-moods'], queryFn: () => api.get<LeadMood[]>('/lead-mood') })
}

export function useVisitors() {
  return useQuery({
    queryKey: ['visitors'],
    queryFn: () => api.get<{ id: number; fullName: string }[]>('/lead-visitor/visitor/all'),
  })
}

/* Users */

const ALL_USERS_LIMIT = 500

/** The server lists each role separately, so they are merged, searched and paged here. */
export function useUsers({ page, limit, search, filter }: ListParams) {
  const user = useAuthStore((state) => state.user)
  const roles = user ? manageableRoles[user.role] : []
  const companyId = user?.companyId
  const query = useQuery({
    queryKey: ['users', companyId, user?.role],
    queryFn: async () => {
      const lists = await Promise.all(
        roles.map((role) =>
          api.get<{ users: User[] }>(getRoleEndpoints(role).list, { page: 1, limit: ALL_USERS_LIMIT, companyId })
        )
      )
      return lists
        .flatMap((list) => list.users)
        .filter((item) => item.companyId === companyId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    enabled: roles.length > 0,
  })

  const needle = search?.toLowerCase()
  const matches = (query.data ?? []).filter(
    (item) =>
      (!filter || item.role === filter) &&
      (!needle || `${item.fullName ?? ''} ${item.email}`.toLowerCase().includes(needle))
  )
  return {
    data: query.data && toPage(matches.slice((page - 1) * limit, page * limit), { total: matches.length, page, limit }),
    error: query.error,
    isPending: query.isPending,
    isPlaceholderData: false,
    refetch: query.refetch,
  }
}

/** People a lead can be assigned to. Sales managers may not reassign leads or list each other. */
export function useSalesManagers() {
  const user = useAuthStore((state) => state.user)
  const companyId = user?.companyId
  return useQuery({
    queryKey: ['users', 'sales-managers', companyId],
    queryFn: async () => {
      const { users } = await api.get<{ users: User[] }>('/user/all/sales-manager', {
        page: 1,
        limit: ALL_USERS_LIMIT,
        companyId,
      })
      return users.filter((item) => item.companyId === companyId)
    },
    enabled: user !== null && user.role !== 'SALESMANAGER',
  })
}

export interface UserValues {
  fullName: string
  email: string
  password?: string
  permissions: string[]
}

export function useSaveUser() {
  const queryClient = useQueryClient()
  const companyId = useAuthStore((state) => state.user?.companyId)
  return useMutation({
    mutationFn: ({ id, role, values }: { id?: number; role: UserRole; values: UserValues }) => {
      const endpoints = getRoleEndpoints(role)
      return id
        ? api.patch(`${endpoints.update}/${id}`, values)
        : api.post(endpoints.create, { ...values, companyId })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: UserRole }) => api.delete(`${getRoleEndpoints(role).remove}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  })
}

/* Dashboard */

export function useLeadStatistics(projectId: number | undefined, period: Period) {
  return useQuery({
    queryKey: ['dashboard', 'leads', projectId, period],
    queryFn: () => api.get<LeadStatistics>(`/dashboard/crm/leads/statistik/${projectId}`, { period }),
    enabled: projectId !== undefined,
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === projectId ? previous : undefined),
  })
}

export function useCashflow(projectId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['dashboard', 'cashflow', projectId],
    queryFn: () => api.get<Cashflow>('/dashboard/cashflow', { projectId }),
    enabled: enabled && projectId !== undefined,
  })
}
