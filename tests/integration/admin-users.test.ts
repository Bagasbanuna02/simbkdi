import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { createTestApp, seedTestUser, createTestSession, cleanupTestData, prisma } from '../helpers'

const app = createTestApp()

let superAdminId: string
let bendaharaJabatanId: string
let userId: string
let superAdminCookie: string
let userCookie: string

beforeAll(async () => {
  await cleanupTestData()
  const jabatan = await prisma.jabatan.create({
    data: { nama: 'Bendahara', permissions: ['kas.write'] },
  })
  bendaharaJabatanId = jabatan.id

  const sa = await seedTestUser('sa@test.com', 'Super Admin', { isSuperAdmin: true })
  const usr = await seedTestUser('usr@test.com', 'Regular User')
  superAdminId = sa.id
  userId = usr.id
  superAdminCookie = `better-auth.session_token=${await createTestSession(superAdminId)}`
  userCookie = `better-auth.session_token=${await createTestSession(userId)}`
})

afterAll(async () => {
  await cleanupTestData()
  await prisma.$disconnect()
})

describe('GET /api/admin/users', () => {
  test('returns 401 without session', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/users'))
    expect(res.status).toBe(401)
  })

  test('returns 403 for non-SUPER_ADMIN', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/users', {
      headers: { cookie: userCookie },
    }))
    expect(res.status).toBe(403)
  })

  test('returns user list for SUPER_ADMIN', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/users', {
      headers: { cookie: superAdminCookie },
    }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.users)).toBe(true)
    expect(body.users.length).toBeGreaterThanOrEqual(2)
    // should include required fields, incl. jabatan relation
    const fields = ['id', 'name', 'email', 'isSuperAdmin', 'jabatanId', 'jabatan', 'blocked', 'createdAt']
    for (const f of fields) expect(f in body.users[0]).toBe(true)
  })
})

describe('GET /api/admin/jabatan', () => {
  test('returns 401 without session', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/jabatan'))
    expect(res.status).toBe(401)
  })

  test('returns 403 for non-SUPER_ADMIN', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/jabatan', {
      headers: { cookie: userCookie },
    }))
    expect(res.status).toBe(403)
  })

  test('returns jabatan list with id, nama, isKetuaUmum for SUPER_ADMIN', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/jabatan', {
      headers: { cookie: superAdminCookie },
    }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.jabatan)).toBe(true)
    const bendahara = body.jabatan.find((j: any) => j.id === bendaharaJabatanId)
    expect(bendahara).toBeDefined()
    expect(bendahara.nama).toBe('Bendahara')
    expect(bendahara.isKetuaUmum).toBe(false)
    // permissions is not part of the picker payload
    expect(bendahara.permissions).toBeUndefined()
  })
})

describe('PUT /api/admin/users/:id/jabatan', () => {
  test('returns 401 without session', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: bendaharaJabatanId }),
    }))
    expect(res.status).toBe(401)
  })

  test('returns 403 for non-SUPER_ADMIN', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: userCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: bendaharaJabatanId }),
    }))
    expect(res.status).toBe(403)
  })

  test('assigns a jabatan to a user', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: bendaharaJabatanId }),
    }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.user.jabatanId).toBe(bendaharaJabatanId)

    const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { jabatanId: true } })
    expect(dbUser!.jabatanId).toBe(bendaharaJabatanId)
  })

  test('unassigns a jabatan by passing null', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: null }),
    }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.user.jabatanId).toBeNull()

    const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { jabatanId: true } })
    expect(dbUser!.jabatanId).toBeNull()
  })

  test('rejects an unknown jabatanId', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: 'does-not-exist' }),
    }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain('tidak ditemukan')
  })

  test('returns 404 for unknown user', async () => {
    const res = await app.handle(new Request('http://localhost/api/admin/users/does-not-exist/jabatan', {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: null }),
    }))
    expect(res.status).toBe(404)
  })

  test('cannot change jabatan of a SUPER_ADMIN', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${superAdminId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: bendaharaJabatanId }),
    }))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toContain('SUPER_ADMIN')
  })

  test('records a JABATAN_ASSIGNED audit log entry', async () => {
    await app.handle(new Request(`http://localhost/api/admin/users/${userId}/jabatan`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ jabatanId: bendaharaJabatanId }),
    }))
    // audit() fires without awaiting inside the handler — poll briefly for it to land
    let entry = null
    for (let i = 0; i < 10 && !entry; i++) {
      entry = await prisma.auditLog.findFirst({
        where: { userId, action: 'JABATAN_ASSIGNED' },
        orderBy: { createdAt: 'desc' },
      })
      if (!entry) await new Promise((r) => setTimeout(r, 20))
    }
    expect(entry).not.toBeNull()
  })
})

describe('PUT /api/admin/users/:id/block', () => {
  test('returns 401 without session', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/block`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked: true }),
    }))
    expect(res.status).toBe(401)
  })

  test('returns 403 for non-SUPER_ADMIN', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/block`, {
      method: 'PUT',
      headers: { cookie: userCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked: true }),
    }))
    expect(res.status).toBe(403)
  })

  test('blocks user and deletes their sessions atomically', async () => {
    // Create extra sessions for the user
    await createTestSession(userId)
    await createTestSession(userId)
    const sessionsBefore = await prisma.session.count({ where: { userId } })
    expect(sessionsBefore).toBeGreaterThanOrEqual(2)

    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/block`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked: true }),
    }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.user.blocked).toBe(true)

    // All sessions deleted
    const sessionsAfter = await prisma.session.count({ where: { userId } })
    expect(sessionsAfter).toBe(0)

    // DB reflects blocked status
    const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { blocked: true } })
    expect(dbUser!.blocked).toBe(true)

    // Unblock
    await prisma.user.update({ where: { id: userId }, data: { blocked: false } })
    userCookie = `better-auth.session_token=${await createTestSession(userId)}`
  })

  test('unblocking does not delete sessions', async () => {
    // Block first
    await prisma.user.update({ where: { id: userId }, data: { blocked: true } })
    await prisma.session.deleteMany({ where: { userId } })
    const sess = await createTestSession(userId)

    const res = await app.handle(new Request(`http://localhost/api/admin/users/${userId}/block`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked: false }),
    }))
    expect(res.status).toBe(200)

    // Session should still exist (not deleted on unblock)
    const token = sess.split('.')[0]
    const session = await prisma.session.findUnique({ where: { token } })
    expect(session).not.toBeNull()

    await prisma.user.update({ where: { id: userId }, data: { blocked: false } })
    userCookie = `better-auth.session_token=${sess}`
  })

  test('cannot block self', async () => {
    const res = await app.handle(new Request(`http://localhost/api/admin/users/${superAdminId}/block`, {
      method: 'PUT',
      headers: { cookie: superAdminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ blocked: true }),
    }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toContain('sendiri')
  })
})
