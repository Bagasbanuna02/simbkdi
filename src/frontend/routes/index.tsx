import { createRoute, redirect } from '@tanstack/react-router'
import { getDefaultRoute } from '@/frontend/hooks/useAuth'
import { authClient } from '@/lib/auth-client'
import { rootRoute } from './__root'
import { HomePage } from './index/HomePage'

export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: async ({ context }) => {
    try {
      const data = await context.queryClient.ensureQueryData({
        queryKey: ['auth', 'session'],
        queryFn: async () => {
          const session = await authClient.getSession()
          return session.data ? { user: session.data.user } : { user: null }
        },
      })
      if (data?.user) {
        throw redirect({
          to: getDefaultRoute({
            isSuperAdmin: data.user.isSuperAdmin ?? false,
            jabatanId: data.user.jabatanId ?? null,
          }),
        })
      }
    } catch (e) {
      if (e instanceof Error) return
      throw e
    }
  },
  component: HomePage,
})
