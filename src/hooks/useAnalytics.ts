import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { dayValue, endOfDay, startOfDay } from '@/lib/leadFilters'
import { api } from '@/services/api'
import type { EmployeeStatistics, ManagerDetail, ManagerSort, ManagerStatistics, TaskStatistics } from '@/types'

/** Days as `date` input values. An empty range means all time. */
export interface DayRange {
  from?: string
  to?: string
}

const toParams = ({ from, to }: DayRange) => (from && to ? { from: startOfDay(from), to: endOfDay(to) } : undefined)

function useProjectAnalytics<T>(name: string, projectId: number | undefined, range: DayRange) {
  return useQuery({
    queryKey: ['analytics', name, projectId, range],
    queryFn: () => api.get<T>(`/analytics/${name}/${projectId}`, toParams(range)),
    enabled: projectId !== undefined,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

/** New leads of the project, counted by the minute they were added (UTC). */
export const useLeadTimeline = (projectId: number | undefined, range: DayRange) =>
  useProjectAnalytics<Record<string, number>>('analystik', projectId, range)

export const useEmployeeStatistics = (projectId: number | undefined, range: DayRange) =>
  useProjectAnalytics<EmployeeStatistics[]>('employee/statistics', projectId, range)

export const useTaskStatistics = (projectId: number | undefined, range: DayRange) =>
  useProjectAnalytics<TaskStatistics>('tasks', projectId, range)

const ACTIVITY_DAYS = 14

/** How many leads the signed-in person left a note on each day, next to the daily limit. */
export function useOwnActivity(projectId: number | undefined) {
  return useQuery({
    queryKey: ['analytics', 'activity', projectId],
    queryFn: async () => {
      const params = { projectId, from: dayValue(ACTIVITY_DAYS - 1), to: dayValue() }
      return (await api.get<{ data: { date: string; limit: number | null; count: number }[] }>('/lead-limit/analytics', params))
        .data
    },
    enabled: projectId !== undefined,
    staleTime: 60_000,
  })
}

const toPeriod = ({ from, to }: DayRange) => (from && to ? { period: 'custom', from, to } : { period: 'all' })

const managerQuery = {
  staleTime: 60_000,
  // A server without these endpoints answers 404; asking again would not help.
  retry: false,
}

/** Sales managers from best to worst. Without a project it covers all of them. */
export function useManagerRating(projectId: number | undefined, range: DayRange, sortBy: ManagerSort, enabled: boolean) {
  return useQuery({
    ...managerQuery,
    enabled,
    queryKey: ['analytics', 'managers', projectId, range, sortBy],
    queryFn: async () =>
      (await api.get<{ data: ManagerStatistics[] }>('/analytics/managers/rating', { ...toPeriod(range), projectId, sortBy })).data,
    placeholderData: keepPreviousData,
  })
}

export function useManagerDetail(userId: number, projectId: number | undefined, range: DayRange, enabled = true) {
  return useQuery({
    ...managerQuery,
    enabled,
    queryKey: ['analytics', 'manager', userId, projectId, range],
    queryFn: () => api.get<ManagerDetail>(`/analytics/managers/${userId}`, { ...toPeriod(range), projectId }),
    placeholderData: (previous, query) => (query?.queryKey[2] === userId ? previous : undefined),
  })
}
