import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { User } from '@/types'

export function useProfile() {
  const userId = useAuthStore((state) => state.user?.id)
  return useQuery({ queryKey: ['profile', userId], queryFn: () => api.get<User>('/user/profile') })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: { fullName?: string; email?: string; img?: File }) => {
      const form = new FormData()
      for (const [key, value] of Object.entries(values)) if (value !== undefined) form.append(key, value)
      return (await api.patch<{ data: User }>('/user/update-me', form)).data
    },
    onSuccess: ({ fullName, email, img }) => {
      // The sidebar shows the same details.
      useAuthStore.getState().updateUser({ fullName, email, img })
      return queryClient.invalidateQueries({ queryKey: ['profile'] })
    },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (values: { email: string; oldPassword: string; newPassword: string }) =>
      api.post<{ accessToken: string }>('/auth/reset-password', values),
    onSuccess: ({ accessToken }) => {
      const { user, setAuth } = useAuthStore.getState()
      if (user) setAuth(user, accessToken)
    },
  })
}
