import { Elysia, t } from 'elysia'
import { appLog } from '../../lib/applog'
import { betterAuthPlugin } from '../../lib/auth-middleware'
import { prisma } from '../../lib/db'
import { redis } from '../../lib/redis'
import { audit, getIp, guardSuperAdmin } from '../../lib/route-helpers'

export const adminUsersWriteRouter = new Elysia({ tags: ['Admin — Users'] })
  .use(betterAuthPlugin)

  .put(
    '/api/admin/users/:id/jabatan',
    async ({ request, params, set, authUser, body }) => {
      const guard = guardSuperAdmin(authUser)
      if (guard) return guard
      const ip = getIp(request)
      const { jabatanId } = body
      const target = await prisma.user.findUnique({
        where: { id: params.id },
        select: { email: true, jabatanId: true, isSuperAdmin: true },
      })
      if (!target) {
        set.status = 404
        return { error: 'User not found' }
      }
      if (target.isSuperAdmin) {
        set.status = 400
        return { error: 'Tidak bisa mengubah jabatan SUPER_ADMIN' }
      }
      if (jabatanId) {
        const jabatan = await prisma.jabatan.findUnique({ where: { id: jabatanId }, select: { id: true } })
        if (!jabatan) {
          set.status = 400
          return { error: 'Jabatan tidak ditemukan' }
        }
      }
      const user = await prisma.user.update({
        where: { id: params.id },
        data: { jabatanId },
        select: {
          id: true,
          name: true,
          email: true,
          isSuperAdmin: true,
          jabatanId: true,
          blocked: true,
          createdAt: true,
        },
      })
      audit(params.id, 'JABATAN_ASSIGNED', { before: target.jabatanId, after: jabatanId, by: authUser!.id }, ip)
      appLog('info', `Jabatan assigned: ${user.email} ${target.jabatanId ?? '(none)'} → ${jabatanId ?? '(none)'}`)
      return { user }
    },
    {
      detail: {
        summary: 'Assign or unassign a user Jabatan',
        description: 'Set jabatanId to a Jabatan id, or null to unassign. Cannot change a SUPER_ADMIN.',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'User with updated jabatan' },
          400: { description: 'Invalid jabatan / cannot change SUPER_ADMIN' },
          401: { description: 'Unauthenticated' },
          403: { description: 'Forbidden — requires SUPER_ADMIN' },
        },
      },
      params: t.Object({ id: t.String({ description: 'User ID' }) }),
      body: t.Object({
        jabatanId: t.Union([t.String(), t.Null()], { description: 'Jabatan id to assign, or null to unassign' }),
      }),
    },
  )

  .put(
    '/api/admin/users/:id/block',
    async ({ request, params, set, authUser, body }) => {
      const guard = guardSuperAdmin(authUser)
      if (guard) return guard
      const ip = getIp(request)
      if (authUser!.id === params.id) {
        set.status = 400
        return { error: 'Tidak bisa memblokir diri sendiri' }
      }
      const { blocked } = body
      const targetUser = await prisma.user.findUnique({ where: { id: params.id }, select: { id: true } })
      if (!targetUser) {
        set.status = 404
        return { error: 'User not found' }
      }
      const sessionTokens = blocked
        ? (await prisma.session.findMany({ where: { userId: params.id }, select: { token: true } })).map(
            (s: { token: string }) => s.token,
          )
        : []
      const [user] = await prisma.$transaction([
        prisma.user.update({
          where: { id: params.id },
          data: { blocked },
          select: {
            id: true,
            name: true,
            email: true,
            isSuperAdmin: true,
            jabatanId: true,
            blocked: true,
            createdAt: true,
          },
        }),
        ...(blocked ? [prisma.session.deleteMany({ where: { userId: params.id } })] : []),
      ])
      // Better Auth's secondaryStorage caches sessions under the raw token (no prefix).
      for (const token of sessionTokens) {
        await redis.del(token).catch((err: unknown) => {
          appLog('warn', `Failed to delete Redis session token on block: ${token}`, String(err))
        })
      }
      const action = blocked ? 'BLOCKED' : 'UNBLOCKED'
      audit(params.id, action, { by: authUser!.id }, ip)
      appLog('info', `User ${action.toLowerCase()}: ${user.email}`)
      return { user }
    },
    {
      detail: {
        summary: 'Block or unblock a user',
        description: 'Block=true deletes all sessions and Redis tokens atomically. Cannot block yourself.',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'User with updated blocked status' },
          400: { description: 'Cannot block yourself' },
          401: { description: 'Unauthenticated' },
          403: { description: 'Forbidden — requires SUPER_ADMIN' },
        },
      },
      params: t.Object({ id: t.String({ description: 'User ID' }) }),
      body: t.Object({
        blocked: t.Boolean({ description: 'true to block, false to unblock' }),
      }),
    },
  )
