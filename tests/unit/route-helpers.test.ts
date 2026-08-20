import { test, expect, describe } from 'bun:test'
import { guardSuperAdmin, guardHasPermission, guardAuth, getIp, notDeleted, softDelete } from '../../src/lib/route-helpers'
import type { AuthUser } from '../../src/lib/auth-middleware'

const makeUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test',
  isSuperAdmin: false,
  jabatanId: null,
  jabatanNama: null,
  jabatanPermissions: [],
  blocked: false,
  ...overrides,
})

describe('guardSuperAdmin', () => {
  test('returns 401 when authUser is null', () => {
    const res = guardSuperAdmin(null)
    expect(res).not.toBeNull()
    expect(res!.status).toBe(401)
  })

  test('returns 403 when not SUPER_ADMIN', () => {
    const res = guardSuperAdmin(makeUser({ isSuperAdmin: false }))
    expect(res).not.toBeNull()
    expect(res!.status).toBe(403)
  })

  test('returns 403 when blocked even if SUPER_ADMIN', () => {
    const res = guardSuperAdmin(makeUser({ isSuperAdmin: true, blocked: true }))
    expect(res).not.toBeNull()
    expect(res!.status).toBe(403)
  })

  test('returns null for valid SUPER_ADMIN', () => {
    expect(guardSuperAdmin(makeUser({ isSuperAdmin: true }))).toBeNull()
  })

  test('response body is valid JSON', async () => {
    const res = guardSuperAdmin(null)
    const body = await res!.json()
    expect(body.error).toBeDefined()
  })

  test('auto-promoted user (isSuperAdmin set post-signup) passes the guard', () => {
    // Mirrors auth.ts's SUPER_ADMIN_EMAILS promotion: once isSuperAdmin flips
    // to true on an existing user, the guard must grant access immediately.
    const promoted = makeUser({ isSuperAdmin: false })
    expect(guardSuperAdmin(promoted)!.status).toBe(403)
    const afterPromotion = { ...promoted, isSuperAdmin: true }
    expect(guardSuperAdmin(afterPromotion)).toBeNull()
  })
})

describe('guardHasPermission', () => {
  test('returns 401 when authUser is null', () => {
    expect(guardHasPermission(null, 'kas.write')!.status).toBe(401)
  })

  test('returns 403 when user has no jabatan permissions', () => {
    expect(guardHasPermission(makeUser(), 'kas.write')!.status).toBe(403)
  })

  test('returns 403 when jabatan lacks the specific permission', () => {
    const user = makeUser({ jabatanId: 'j1', jabatanNama: 'Bendahara', jabatanPermissions: ['kas.read'] })
    expect(guardHasPermission(user, 'kas.write')!.status).toBe(403)
  })

  test('returns 403 when blocked even with the permission', () => {
    const user = makeUser({ jabatanPermissions: ['kas.write'], blocked: true })
    expect(guardHasPermission(user, 'kas.write')!.status).toBe(403)
  })

  test('returns null when jabatan has the permission', () => {
    const user = makeUser({ jabatanId: 'j1', jabatanNama: 'Bendahara', jabatanPermissions: ['kas.write'] })
    expect(guardHasPermission(user, 'kas.write')).toBeNull()
  })

  test('returns null for SUPER_ADMIN regardless of permission list', () => {
    const user = makeUser({ isSuperAdmin: true, jabatanPermissions: [] })
    expect(guardHasPermission(user, 'kas.write')).toBeNull()
  })
})

describe('guardAuth', () => {
  test('returns 401 when authUser is null', () => {
    expect(guardAuth(null)!.status).toBe(401)
  })

  test('returns 403 when blocked', () => {
    expect(guardAuth(makeUser({ blocked: true }))!.status).toBe(403)
  })

  test('returns null for any non-blocked authenticated user', () => {
    expect(guardAuth(makeUser())).toBeNull()
    expect(guardAuth(makeUser({ isSuperAdmin: true }))).toBeNull()
    expect(guardAuth(makeUser({ jabatanId: 'j1', jabatanPermissions: ['kas.read'] }))).toBeNull()
  })
})

describe('getIp', () => {
  test('extracts first IP from x-forwarded-for', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
    })
    expect(getIp(req)).toBe('1.2.3.4')
  })

  test('falls back to x-real-ip', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-real-ip': '9.9.9.9' },
    })
    expect(getIp(req)).toBe('9.9.9.9')
  })

  test('returns "unknown" when no IP header', () => {
    const req = new Request('http://localhost/')
    expect(getIp(req)).toBe('unknown')
  })

  test('trims whitespace from forwarded-for', () => {
    const req = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '  1.1.1.1  , 2.2.2.2' },
    })
    expect(getIp(req)).toBe('1.1.1.1')
  })
})

describe('notDeleted + softDelete', () => {
  test('notDeleted is { deletedAt: null }', () => {
    expect(notDeleted).toEqual({ deletedAt: null })
  })

  test('softDelete returns deletedAt as Date', () => {
    const before = Date.now()
    const result = softDelete()
    const after = Date.now()
    expect(result.deletedAt).toBeInstanceOf(Date)
    expect(result.deletedAt.getTime()).toBeGreaterThanOrEqual(before)
    expect(result.deletedAt.getTime()).toBeLessThanOrEqual(after)
  })
})
