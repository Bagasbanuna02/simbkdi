import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { createTestApp, seedTestUser, createTestSession, cleanupTestData, prisma } from '../helpers'

const app = createTestApp()

let userId: string

beforeAll(async () => {
  await cleanupTestData()
  const user = await seedTestUser('flow@example.com', 'Flow User')
  userId = user.id
})

afterAll(async () => {
  await cleanupTestData()
  await prisma.$disconnect()
})

describe('Full auth flow: session → sign-out → session', () => {
  test('complete auth lifecycle', async () => {
    // Auth is Google OAuth only — there is no email/password sign-in endpoint to
    // drive this test through. Simulate the post-OAuth state the real flow would
    // produce (a signed session cookie) and exercise session check → sign-out.
    const token = await createTestSession(userId)

    // 1. Check session — should be valid
    const sessionRes = await app.handle(new Request('http://localhost/api/auth/get-session', {
      headers: { cookie: `better-auth.session_token=${token}` },
    }))
    expect(sessionRes.status).toBe(200)
    const sessionBody = await sessionRes.json()
    expect(sessionBody.user).toBeDefined()
    expect(sessionBody.user.email).toBe('flow@example.com')

    // 2. Sign Out
    const signOutRes = await app.handle(new Request('http://localhost/api/auth/sign-out', {
      method: 'POST',
      headers: { cookie: `better-auth.session_token=${token}` },
    }))
    expect(signOutRes.status).toBe(200)

    // 3. Check session again — should be null
    const afterSignOutRes = await app.handle(new Request('http://localhost/api/auth/get-session', {
      headers: { cookie: `better-auth.session_token=${token}` },
    }))
    expect(afterSignOutRes.status).toBe(200)
    const afterText = await afterSignOutRes.text()
    // Better Auth returns literal null body when session is gone
    expect(afterText === 'null' || afterText === '').toBe(true)
  })
})
