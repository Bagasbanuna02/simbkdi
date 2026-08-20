export * from './shared.types'

// ─── Constants ─────────────────────────────────────────────────────────────

export const PAGE_SIZE = 25

export function jabatanBadge(u: { isSuperAdmin: boolean; jabatan: { nama: string } | null }): {
  color: string
  label: string
} {
  if (u.isSuperAdmin) return { color: 'red', label: 'Super Admin' }
  if (u.jabatan) return { color: 'violet', label: u.jabatan.nama }
  return { color: 'blue', label: 'Belum ada jabatan' }
}

export const levelBadge: Record<string, { color: string }> = {
  info: { color: 'blue' },
  warn: { color: 'yellow' },
  error: { color: 'red' },
}

export const actionBadge: Record<string, { color: string; label: string }> = {
  LOGIN: { color: 'green', label: 'Login' },
  LOGOUT: { color: 'gray', label: 'Logout' },
  LOGIN_FAILED: { color: 'orange', label: 'Login Failed' },
  LOGIN_BLOCKED: { color: 'red', label: 'Login Blocked' },
  BLOCKED: { color: 'red', label: 'Blocked' },
  UNBLOCKED: { color: 'teal', label: 'Unblocked' },
  JABATAN_ASSIGNED: { color: 'violet', label: 'Jabatan Assigned' },
  JABATAN_CREATED: { color: 'green', label: 'Jabatan Created' },
  JABATAN_UPDATED: { color: 'indigo', label: 'Jabatan Updated' },
  JABATAN_DELETED: { color: 'red', label: 'Jabatan Deleted' },
}

export const METHOD_COLORS: Record<string, string> = {
  GET: 'blue',
  POST: 'green',
  PUT: 'orange',
  PATCH: 'yellow',
  DELETE: 'red',
  WS: 'violet',
  ALL: 'gray',
  PAGE: 'teal',
}

export const AUTH_COLORS: Record<string, string> = {
  public: 'gray',
  authenticated: 'blue',
  superAdmin: 'red',
  hasPermission: 'cyan',
  secret: 'orange',
}

export const CATEGORY_COLORS: Record<string, string> = {
  frontend: 'blue',
  auth: 'green',
  admin: 'violet',
  utility: 'gray',
  mcp: 'yellow',
  realtime: 'teal',
}

export const COVERAGE_COLORS: Record<string, string> = {
  covered: 'green',
  partial: 'yellow',
  uncovered: 'red',
}

export type LayoutType = 'horizontal' | 'vertical' | 'radial' | 'force'

export const projectSubViews = [
  { group: 'Architecture', value: 'api-routes', label: 'API Routes' },
  { group: 'Architecture', value: 'file-structure', label: 'File Structure' },
  { group: 'Architecture', value: 'user-flow', label: 'User Flow' },
  { group: 'Architecture', value: 'data-flow', label: 'Data Flow' },
  { group: 'DevOps', value: 'env-map', label: 'Env Variables' },
  { group: 'DevOps', value: 'test-coverage', label: 'Test Coverage' },
  { group: 'DevOps', value: 'dependencies', label: 'Dependencies' },
  { group: 'DevOps', value: 'migrations', label: 'Migrations' },
  { group: 'Live', value: 'sessions', label: 'Sessions' },
  { group: 'Live', value: 'live-requests', label: 'Live Requests' },
] as const

export type ProjectSubView = (typeof projectSubViews)[number]['value']
