import type { Prisma } from '../../generated/prisma/client'
import type { AuthUser } from './auth-middleware'
import { prisma } from './db'

// Soft delete helpers — kept for future domain models that need soft-delete
export const notDeleted = { deletedAt: null } as const
export function softDelete() {
  return { deletedAt: new Date() }
}

export function getIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? request.headers.get('x-real-ip') ?? 'unknown'
}

export function audit(userId: string | null, action: string, metadata: Record<string, unknown> | null, ip: string) {
  prisma.auditLog
    .create({ data: { userId, action, metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined, ip } })
    .catch(() => {})
}

export function guardSuperAdmin(authUser: AuthUser | null): Response | null {
  if (!authUser)
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  if (authUser.blocked || !authUser.isSuperAdmin)
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  return null
}

// true if isSuperAdmin, or the user's Jabatan has been granted `permissionKey`
export function guardHasPermission(authUser: AuthUser | null, permissionKey: string): Response | null {
  if (!authUser)
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  if (authUser.blocked || !(authUser.isSuperAdmin || authUser.jabatanPermissions.includes(permissionKey)))
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  return null
}

export function guardAuth(authUser: AuthUser | null): Response | null {
  if (!authUser)
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  if (authUser.blocked)
    return new Response(JSON.stringify({ error: 'Forbidden' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    })
  return null
}
