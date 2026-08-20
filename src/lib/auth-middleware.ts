import { Elysia } from 'elysia'
import { auth } from './auth'
import { prisma } from './db'

export type AuthUser = {
  id: string
  email: string
  name: string
  isSuperAdmin: boolean
  jabatanId: string | null
  jabatanNama: string | null
  jabatanPermissions: string[]
  blocked: boolean
}

type BetterAuthUser = typeof auth.$Infer.Session.user

// Mount Better Auth handler + derive authUser from session cookie on every request
export const betterAuthPlugin = new Elysia({ name: 'better-auth' })
  .mount(auth.handler)
  .derive({ as: 'global' }, async ({ request: { headers } }) => {
    const session = await auth.api.getSession({ headers })
    if (!session) return { authUser: null as AuthUser | null }
    const u = session.user as BetterAuthUser

    const jabatanId = u.jabatanId ?? null
    const jabatan = jabatanId
      ? await prisma.jabatan.findUnique({ where: { id: jabatanId }, select: { nama: true, permissions: true } })
      : null

    return {
      authUser: {
        id: u.id,
        email: u.email,
        name: u.name,
        isSuperAdmin: u.isSuperAdmin ?? false,
        jabatanId,
        jabatanNama: jabatan?.nama ?? null,
        jabatanPermissions: jabatan?.permissions ?? [],
        blocked: u.blocked ?? false,
      } as AuthUser | null,
    }
  })
