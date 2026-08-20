import { z } from 'zod'
import type { Prisma } from '../../../generated/prisma/client'
import { appLog } from '../../../src/lib/applog'
import { prisma } from '../../../src/lib/db'
import { jsonText, type ToolModule } from './shared'

async function audit(userId: string | null, action: string, metadata: Record<string, unknown> | null) {
  await prisma.auditLog
    .create({
      data: { userId, action, metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined, ip: 'mcp' },
    })
    .catch(() => {})
}

export const adminTools: ToolModule = {
  name: 'admin',
  scope: 'admin',
  register(server) {
    server.registerTool(
      'admin_assign_jabatan',
      {
        title: 'Assign user jabatan',
        description: 'Set jabatanId to a Jabatan id, or null to unassign. Cannot change a SUPER_ADMIN.',
        inputSchema: z.object({
          userId: z.string(),
          jabatanId: z.string().nullable(),
        }),
      },
      async ({ userId, jabatanId }) => {
        const user = await prisma.user.findUnique({ where: { id: userId } })
        if (!user) return jsonText({ error: 'User not found' })
        if (user.isSuperAdmin) return jsonText({ error: 'Cannot change jabatan of SUPER_ADMIN' })
        if (jabatanId) {
          const jabatan = await prisma.jabatan.findUnique({ where: { id: jabatanId } })
          if (!jabatan) return jsonText({ error: 'Jabatan not found' })
        }
        const updated = await prisma.user.update({
          where: { id: userId },
          data: { jabatanId },
          select: { id: true, email: true, jabatanId: true },
        })
        await audit(userId, 'MCP_JABATAN_ASSIGNED', { before: user.jabatanId, after: jabatanId })
        appLog('info', `MCP: jabatan ${user.email} -> ${jabatanId ?? '(none)'}`)
        return jsonText({ ok: true, user: updated })
      },
    )

    server.registerTool(
      'admin_block_user',
      {
        title: 'Block user',
        description: 'Block a user and revoke all their sessions',
        inputSchema: z.object({
          userId: z.string(),
          reason: z.string().optional(),
        }),
      },
      async ({ userId, reason }) => {
        const user = await prisma.user.findUnique({ where: { id: userId } })
        if (!user) return jsonText({ error: 'User not found' })
        await prisma.$transaction([
          prisma.user.update({ where: { id: userId }, data: { blocked: true } }),
          prisma.session.deleteMany({ where: { userId } }),
        ])
        await audit(userId, 'MCP_BLOCKED', reason ? { reason } : null)
        appLog('warn', `MCP: blocked ${user.email}`, reason)
        return jsonText({ ok: true, userId })
      },
    )

    server.registerTool(
      'admin_unblock_user',
      {
        title: 'Unblock user',
        description: 'Remove the blocked flag from a user',
        inputSchema: z.object({ userId: z.string() }),
      },
      async ({ userId }) => {
        const user = await prisma.user.findUnique({ where: { id: userId } })
        if (!user) return jsonText({ error: 'User not found' })
        await prisma.user.update({ where: { id: userId }, data: { blocked: false } })
        await audit(userId, 'MCP_UNBLOCKED', null)
        appLog('info', `MCP: unblocked ${user.email}`)
        return jsonText({ ok: true, userId })
      },
    )

    server.registerTool(
      'admin_revoke_sessions',
      {
        title: 'Revoke user sessions',
        description: 'Delete all sessions for a user (force logout everywhere)',
        inputSchema: z.object({ userId: z.string() }),
      },
      async ({ userId }) => {
        const { count } = await prisma.session.deleteMany({ where: { userId } })
        await audit(userId, 'MCP_SESSIONS_REVOKED', { count })
        appLog('info', `MCP: revoked ${count} sessions for ${userId}`)
        return jsonText({ ok: true, revoked: count })
      },
    )
  },
}
