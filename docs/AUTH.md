# Auth

Better Auth v1.6.9. Google OAuth only (no email/password). Session-based, HttpOnly signed cookies, Redis secondary storage.

## Key Files

- `src/lib/auth.ts` — Better Auth instance (Prisma adapter, Redis storage, Google OAuth, hooks)
- `src/lib/auth-middleware.ts` — Elysia `derive` plugin, injects `authUser` globally (loads `Jabatan` relation)
- `src/lib/auth-client.ts` — Better Auth React client for frontend
- `src/lib/route-helpers.ts` — `guardSuperAdmin`, `guardHasPermission`, `guardAuth`
- `src/lib/env.ts` — requires `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`

## Endpoints (Better Auth native)

- `POST /api/auth/sign-in/social` — Google OAuth initiate
- `GET /api/auth/callback/google` — Google OAuth callback
- `POST /api/auth/sign-out` — logout, deletes session
- `GET /api/auth/get-session` — current session (returns `null` body if none)
- `GET /api/dev-auth/login-as/:email?redirect=/path` — dev only, no password check

Email/password is **not configured** — `emailAndPassword` is absent from the Better Auth config in
`src/lib/auth.ts`, so Better Auth's built-in `/sign-in/email` and `/sign-up/email` routes are inactive.
Google OAuth is the only sign-in method.

## Session Storage

Sessions stored in Redis under the raw session token as key (no prefix) and persisted to DB
(`storeSessionInDatabase: true`).
Cookie: `better-auth.session_token=<token>.<HMAC-SHA256-b64>` (signed).
Cookie cache **disabled** — jabatan/blocked can change; Redis is fast enough.

## Custom Fields

`isSuperAdmin`, `jabatanId`, and `blocked` declared as `additionalFields` — stored in `user` table.
`jabatanId` is a nullable FK to `Jabatan`; `authUser` resolves the relation on every request to expose
`jabatanNama` and `jabatanPermissions` (see below).

## SUPER_ADMIN Auto-Promote

Two layers:
1. `databaseHooks.user.create.before` — sets `isSuperAdmin: true` on first sign-up if email is in
   `SUPER_ADMIN_EMAILS`. Ensures first session has correct access.
2. After sign-in hook — promotes existing users and overwrites their cached Redis session
   (`src/lib/auth-session-cache.ts`, keyed by the raw token) immediately.

## Blocked Users

After sign-in hook: deletes session + throws `APIError('FORBIDDEN')` if `user.blocked = true`.
On admin block: deletes all DB sessions + deletes all cached Redis session keys (raw token) for that user.

## AuthUser Shape (`src/lib/auth-middleware.ts`)

```ts
type AuthUser = {
  id: string
  email: string
  name: string
  isSuperAdmin: boolean
  jabatanId: string | null
  jabatanNama: string | null
  jabatanPermissions: string[]
  blocked: boolean
}
```

`jabatanNama`/`jabatanPermissions` are looked up from the `Jabatan` relation on each request — `[]`/`null`
when the user has no jabatan.

## Route Guards (`src/lib/route-helpers.ts`)

```ts
const guard = guardSuperAdmin(authUser)                        // returns Response | null
const guard = guardHasPermission(authUser, 'permission.key')   // isSuperAdmin OR jabatanPermissions includes key
const guard = guardAuth(authUser)                               // logged in + not blocked
if (guard) return guard
```

## Jabatan-Based Access

No hardcoded role enum. Access is `isSuperAdmin` (full access) or membership in a `Jabatan` that carries
specific `permissions` (string keys, granted per-jabatan by a SUPER_ADMIN via the admin panel). A user
with no `jabatanId` has no elevated access.

| Condition | Default Route | Access |
|-----------|--------------|--------|
| `isSuperAdmin` | `/dev` | `/dev`, `/dashboard`, `/profile` |
| `jabatanId != null` | `/dashboard` | `/dashboard`, `/profile` |
| no jabatan | `/profile` | `/profile` |

`getDefaultRoute(user)` in `src/frontend/hooks/useAuth.ts`.
Blocked users redirect to `/blocked` from all protected routes.

## Jabatan Management

`Jabatan` (nama, `isKetuaUmum`, `permissions: string[]`) is not seeded — the first Jabatan (Ketua Umum) is
created manually by a SUPER_ADMIN via the dev/admin panel, per `docs-local/decisions.md`. Full Jabatan
CRUD (create/edit/permission-checkboxes) is a separate, not-yet-built feature; today only a minimal
read-only list (`GET /api/admin/jabatan`) and assign/unassign
(`PUT /api/admin/users/:id/jabatan`) exist — see `docs/API.md`.
