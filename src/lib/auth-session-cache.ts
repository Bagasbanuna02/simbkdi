import { redis } from './redis'

/**
 * Overwrites Better Auth's Redis-cached session payload for one token.
 *
 * Better Auth's secondaryStorage caches sessions under the raw session token
 * as the key (no prefix) — see `secondaryStorage.set(data.token, ...)` in
 * better-auth's internal-adapter. We write unconditionally rather than
 * get-then-patch: a get-first approach silently no-ops forever if the key
 * ever mismatches again, exactly like the bug this replaces.
 */
export async function overwriteCachedSessionUser(
  token: string,
  expiresAt: Date,
  session: unknown,
  user: Record<string, unknown>,
  patch: Record<string, unknown>,
) {
  const ttlSeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000)
  if (ttlSeconds <= 0) return

  await redis.set(token, JSON.stringify({ session, user: { ...user, ...patch } }), 'EX', ttlSeconds)
}
