# Database & Storage

## PostgreSQL (Prisma v7)

Client generated to `./generated/prisma` (gitignored). Import via `src/lib/db.ts`:
```ts
import { prisma } from './lib/db'
```

Commands: `bun run db:migrate` | `bun run db:seed` | `bun run db:generate`

### Test Database Isolation

`bun test` sets `NODE_ENV=test` automatically. When set, `src/lib/db.ts`
(`resolveDatabaseUrl()`) connects to **`TEST_DATABASE_URL`** instead of
`DATABASE_URL`, so the suite's destructive `cleanupTestData()` never wipes the
dev/prod database.

**Fail-closed, not fail-open.** Under `NODE_ENV=test`, `resolveDatabaseUrl()`
**throws** if `TEST_DATABASE_URL` is unset, or if it equals `DATABASE_URL` —
it never silently falls back to the dev DB. `cleanupTestData()` runs the same
check (`assertTestDatabase()`) as a final guard before deleting rows. This is
defense-in-depth: a misconfigured env aborts the run instead of wiping dev data.

**Where `TEST_DATABASE_URL` lives — `.env.test`, not `.env`.** `bun test` loads
`.env.test` in addition to `.env`. Due to a Bun precedence quirk
([#6840](https://github.com/oven-sh/bun/issues/6840)), a variable present in
**both** files takes its value from `.env` — so you cannot override `DATABASE_URL`
from `.env.test`. The test DB therefore uses its **own** variable,
`TEST_DATABASE_URL`, defined **only** in `.env.test` (gitignored). Keeping it out
of `.env` guarantees the dev DB and the wiped test DB never share a config
surface. Template: `.env.test.example`.

Setup once:
```bash
createdb simbkdi-test
cp .env.test.example .env.test          # then edit the URL
DATABASE_URL="postgresql://.../simbkdi-test" bun run db:migrate
```

### Schema (`prisma/schema.prisma`)

Auth / core:

| Model | Key Fields |
|-------|-----------|
| `User` | id, name, email, isSuperAdmin, jabatanId?, status (RegistrationStatus), blocked, emailVerified, image, + Jamaah profile fields (nik?, tempatLahir?, tglLahir?, jenisKelamin?, noHp?, alamat?, rtRw?, kelurahan?, kecamatan?, kota?, provinsi?, statusKK?, kepalaKeluargaRef?), timestamps |
| `Session` | id, token (unique), userId, expiresAt, ipAddress, userAgent, timestamps |
| `Account` | id, accountId, providerId, userId, accessToken?, refreshToken?, idToken?, scope? — Better Auth OAuth credential storage |
| `Verification` | id, identifier, value, expiresAt — Better Auth email verification |
| `AuditLog` | id, userId?, action, metadata (Json?), ip?, createdAt |
| `Jabatan` | id, nama (unique), isKetuaUmum, permissions (String[]), timestamps |

Musholla / Kas / RKP domain (schema only — no API/UI built yet, see `docs-local/schema-design.md`):

| Model | Key Fields |
|-------|-----------|
| `MusholaConfig` | id (always 1), nama, alamat, kelurahan?, kecamatan?, kota?, provinsi?, telepon?, updatedAt |
| `KasKategori` | id, nama, tipe (KasTipe), aktif, createdAt — unique on (nama, tipe) |
| `Kas` | id, tanggal, tipe (KasTipe), kategoriId, nominal, keterangan, buktiUrl?, dicatatOlehId, timestamps |
| `Regu` | id, nama, ketuaId, status (ReguStatus), timestamps |
| `ReguMember` | id, reguId, userId, joinedAt — unique on (reguId, userId) |
| `PiketSchedule` | id, reguId, tanggal, jumlahHadir?, catatan?, timestamps |
| `Pengajian` | id, nama, tipe (PengajianTipe), frekuensi? (PengajianFrekuensi), hari?, tanggalMulai, waktuMulai, waktuSelesai, ustadz, lokasi, deskripsi?, kapasitas?, posterUrl?, timestamps |
| `PengajianPeserta` | id, pengajianId, userId, createdAt — unique on (pengajianId, userId) |

Enums: `RegistrationStatus` = `PENDING \| ACTIVE \| REJECTED`; `Gender` = `LAKI_LAKI \| PEREMPUAN`;
`StatusKK` = `KEPALA_KELUARGA \| ANGGOTA_KELUARGA`; `KasTipe` = `PEMASUKAN \| PENGELUARAN`;
`ReguStatus` = `AKTIF \| NONAKTIF`; `PengajianTipe` = `RUTIN \| INSIDENTAL`;
`PengajianFrekuensi` = `MINGGUAN \| DUA_MINGGUAN \| BULANAN`.

`User.status` (`RegistrationStatus`) models the future member-registration approval flow — not yet wired
into auth guards or any route; today every user behaves the same regardless of `status`.

### Seed (`prisma/seed.ts`)

Google-OAuth-only — no password hashing. Upserts 3 demo users by email (`isSuperAdmin` set directly, no
`Account` credential row needed since sign-in is via Google):
`superadmin@example.com` (isSuperAdmin), `admin@example.com`, `user@example.com`.
Also promotes any email listed in `SUPER_ADMIN_EMAIL` to `isSuperAdmin` if already present.
Seeds 12 `KasKategori` rows (7 PEMASUKAN, 5 PENGELUARAN) and one `MusholaConfig` row (`id=1`,
placeholder alamat). Does **not** seed `Jabatan` — the first Jabatan (Ketua Umum) is created manually by
a SUPER_ADMIN via the admin panel.

## Redis

Bun native `Bun.RedisClient` — no external package. Import via `src/lib/redis.ts`:
```ts
import { redis } from './lib/redis'
```

### Key Namespaces

| Key Pattern | Content | Owner |
|-------------|---------|-------|
| `<token>` (raw session token, no prefix) | `{ session, user }` JSON — Better Auth session cache | Better Auth |
| `active-sessions-<userId>` | `[{ token, expiresAt }]` — active session list | Better Auth |
| `app:logs` | Redis List, max 500 entries (LTRIM) | `src/lib/applog.ts` |
| `app:logs:next_id` | Auto-increment for log IDs | `src/lib/applog.ts` |

### App Logs (`src/lib/applog.ts`)

```ts
appLog(level, message, detail?)   // 'info' | 'warn' | 'error'
getAppLogs({ level?, limit?, afterId? })
clearAppLogs()
```

Logs API requests via `onAfterResponse` hook (skips `/api/auth/*`). Auto-rotates to 500 entries.

## Audit Logs (DB)

Persistent user activity trail in `AuditLog` table (`metadata` is a free-form `Json?` field, not a plain
string). Actions currently recorded: `JABATAN_ASSIGNED`, `BLOCKED`, `UNBLOCKED`
(`src/routes/admin/users.write.ts`). Auto-cleanup: records older than `AUDIT_LOG_RETENTION_DAYS`
(default 90) — runs on startup + every 24h.
