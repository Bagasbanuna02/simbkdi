import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { authClient } from '@/lib/auth-client'

export interface User {
  id: string
  name: string
  email: string
  isSuperAdmin: boolean
  jabatanId: string | null
  blocked: boolean
  image?: string | null
}

export function getDefaultRoute(user: { isSuperAdmin: boolean; jabatanId: string | null }): string {
  if (user.isSuperAdmin) return '/dev'
  if (user.jabatanId) return '/dashboard'
  return '/profile'
}

export function useSession() {
  const session = authClient.useSession()
  const sessionUser = session.data?.user

  return {
    data: sessionUser
      ? {
          user: {
            id: sessionUser.id,
            name: sessionUser.name,
            email: sessionUser.email,
            isSuperAdmin: sessionUser.isSuperAdmin ?? false,
            jabatanId: sessionUser.jabatanId ?? null,
            blocked: sessionUser.blocked ?? false,
            image: sessionUser.image ?? null,
          } satisfies User,
        }
      : null,
    isLoading: session.isPending,
    error: session.error,
  }
}

export function useLogout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => authClient.signOut(),
    onSuccess: () => {
      queryClient.setQueryData(['auth', 'session'], null)
      queryClient.invalidateQueries({ queryKey: ['auth'] })
      navigate({ to: '/login' })
    },
  })
}
