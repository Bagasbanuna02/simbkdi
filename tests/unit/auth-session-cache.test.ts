import { test, expect, describe, afterEach } from 'bun:test'
import { overwriteCachedSessionUser } from '../../src/lib/auth-session-cache'
import { redis } from '../../src/lib/redis'

// Regression test for the bug where the cache patch used a `ba:kv:<token>`
// key that Better Auth never writes to — Better Auth's secondaryStorage
// caches sessions under the raw token, so the patch silently no-op'd and
// promoted/blocked users kept stale cached session data. See docs/AUTH.md.
describe('overwriteCachedSessionUser', () => {
  const tokens: string[] = []
  const makeToken = () => {
    const token = `test-session-cache-${crypto.randomUUID()}`
    tokens.push(token)
    return token
  }

  afterEach(async () => {
    await Promise.all(tokens.splice(0).map((t) => redis.del(t)))
  })

  test('writes the cache entry under the raw token, not a prefixed key', async () => {
    const token = makeToken()
    const expiresAt = new Date(Date.now() + 60_000)

    await overwriteCachedSessionUser(token, expiresAt, { token }, { id: 'u1', isSuperAdmin: false }, { isSuperAdmin: true })

    const rawHit = await redis.get(token)
    const prefixedHit = await redis.get(`ba:kv:${token}`)

    expect(rawHit).not.toBeNull()
    expect(prefixedHit).toBeNull()
  })

  test('applies the patch on top of the existing user fields', async () => {
    const token = makeToken()
    const expiresAt = new Date(Date.now() + 60_000)

    await overwriteCachedSessionUser(
      token,
      expiresAt,
      { token, id: 'session-1' },
      { id: 'u1', email: 'a@example.com', isSuperAdmin: false },
      { isSuperAdmin: true },
    )

    const cached = JSON.parse((await redis.get(token))!)
    expect(cached.user).toEqual({ id: 'u1', email: 'a@example.com', isSuperAdmin: true })
    expect(cached.session).toEqual({ token, id: 'session-1' })
  })

  test('does not write anything when the session has already expired', async () => {
    const token = makeToken()
    const expiresAt = new Date(Date.now() - 1_000)

    await overwriteCachedSessionUser(token, expiresAt, { token }, { id: 'u1' }, { isSuperAdmin: true })

    expect(await redis.get(token)).toBeNull()
  })
})
