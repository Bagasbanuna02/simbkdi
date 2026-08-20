# API Routes

## Admin API (SUPER_ADMIN only)

All routes guarded by `guardSuperAdmin(authUser)` in `src/app.ts`.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/users` | List all users (isSuperAdmin, jabatan, blocked, createdAt) |
| PUT | `/api/admin/users/:id/jabatan` | Assign/unassign a Jabatan (body `{ jabatanId: string \| null }`, not SUPER_ADMIN) |
| GET | `/api/admin/jabatan` | Minimal read-only Jabatan list (id, nama, isKetuaUmum) for the assign picker |
| PUT | `/api/admin/users/:id/block` | Block/unblock (deletes sessions + Redis keys on block) |
| GET | `/api/admin/presence` | Online user IDs |
| GET | `/api/admin/logs/app` | App logs from Redis (filter: level, limit, afterId) |
| GET | `/api/admin/logs/audit` | Audit logs from DB (filter: userId, action, limit) |
| DELETE | `/api/admin/logs/app` | Clear Redis app logs |
| DELETE | `/api/admin/logs/audit` | Clear DB audit logs |
| GET | `/api/admin/schema` | Parsed Prisma schema (models/fields/relations/enums) |
| GET | `/api/admin/routes` | All route metadata with summary stats |
| GET | `/api/admin/project-structure` | File list with line counts, exports, imports |
| GET | `/api/admin/env-map` | Env vars with set/unset status and consuming files |
| GET | `/api/admin/test-coverage` | Source ↔ test file mapping with coverage status |
| GET | `/api/admin/dependencies` | NPM packages with versions and importing files |
| GET | `/api/admin/migrations` | Prisma migration timeline with SQL preview |
| GET | `/api/admin/sessions` | Active sessions with online status and jabatan breakdown |
| GET | `/api/admin/file-health` | Scan project files vs limits in `docs/FILE-HEALTH.md` — status ok/warn/critical/exempt, worst offenders |

## Utility

- `GET /health` — `{ status: 'ok' }`
- `GET /api/version` — `{ name, version }` from package.json
- `GET /api/changelog` — latest changelog entry as JSON (`{ version, date, sections }`). Pass `?all=true` for all versions.
- `GET /llms.txt` — auto-generated plain-text project summary for LLMs (routes, schema, env, recent changes). Rebuilt live from sources on each request. Also generatable as a static file via `bun run docs:llms`.
- `GET /api/hello` / `PUT /api/hello` / `GET /api/hello/:name`

## WebSocket

- `WS /ws/presence` — real-time presence. Auth via session cookie. Tracks in-memory (`src/lib/presence.ts`). Broadcasts online list to admin subscribers on connect/disconnect.

## MCP over HTTP

- `POST /mcp` — readonly with `MCP_SECRET` bearer, full with `MCP_SECRET_ADMIN`
