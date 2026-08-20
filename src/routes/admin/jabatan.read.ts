import { Elysia } from 'elysia'
import { betterAuthPlugin } from '../../lib/auth-middleware'
import { prisma } from '../../lib/db'
import { guardSuperAdmin } from '../../lib/route-helpers'

export const adminJabatanReadRouter = new Elysia({ tags: ['Admin — Users'] })
  .use(betterAuthPlugin)

  .get(
    '/api/admin/jabatan',
    async ({ authUser }) => {
      const guard = guardSuperAdmin(authUser)
      if (guard) return guard
      const jabatan = await prisma.jabatan.findMany({
        select: { id: true, nama: true, isKetuaUmum: true },
        orderBy: { nama: 'asc' },
      })
      return { jabatan }
    },
    {
      detail: {
        summary: 'List all Jabatan',
        description: 'Minimal read-only Jabatan list for the assign-jabatan picker. Requires SUPER_ADMIN.',
        security: [{ cookieAuth: [] }],
        responses: {
          200: { description: 'Jabatan list' },
          401: { description: 'Unauthenticated' },
          403: { description: 'Forbidden — requires SUPER_ADMIN' },
        },
      },
    },
  )
