import { Elysia } from 'elysia'
import { adminJabatanReadRouter } from './jabatan.read'
import { adminUsersReadRouter } from './users.read'
import { adminUsersWriteRouter } from './users.write'

export const adminUsersRouter = new Elysia()
  .use(adminUsersReadRouter)
  .use(adminUsersWriteRouter)
  .use(adminJabatanReadRouter)
