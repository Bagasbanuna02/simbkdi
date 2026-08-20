import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
})

const SUPER_ADMIN_EMAILS = (process.env.SUPER_ADMIN_EMAIL ?? '').split(',').map((e) => e.trim()).filter(Boolean)

async function upsertUser(email: string, name: string, isSuperAdmin: boolean) {
  await prisma.user.upsert({
    where: { email },
    update: { name, isSuperAdmin },
    create: { email, name, isSuperAdmin },
  })
  console.log(`Seeded: ${email}${isSuperAdmin ? ' (SUPER_ADMIN)' : ''}`)
}

const KAS_KATEGORI: { nama: string; tipe: 'PEMASUKAN' | 'PENGELUARAN' }[] = [
  { nama: 'Infaq Jumat', tipe: 'PEMASUKAN' },
  { nama: 'Infaq Harian', tipe: 'PEMASUKAN' },
  { nama: 'Donasi', tipe: 'PEMASUKAN' },
  { nama: 'Zakat', tipe: 'PEMASUKAN' },
  { nama: 'Wakaf', tipe: 'PEMASUKAN' },
  { nama: 'Hibah', tipe: 'PEMASUKAN' },
  { nama: 'Lainnya', tipe: 'PEMASUKAN' },
  { nama: 'Operasional', tipe: 'PENGELUARAN' },
  { nama: 'Renovasi', tipe: 'PENGELUARAN' },
  { nama: 'Kegiatan', tipe: 'PENGELUARAN' },
  { nama: 'Honorarium', tipe: 'PENGELUARAN' },
  { nama: 'Lainnya', tipe: 'PENGELUARAN' },
]

async function seedKasKategori() {
  for (const k of KAS_KATEGORI) {
    await prisma.kasKategori.upsert({
      where: { nama_tipe: { nama: k.nama, tipe: k.tipe } },
      update: {},
      create: k,
    })
  }
  console.log(`Seeded: ${KAS_KATEGORI.length} KasKategori`)
}

async function seedMusholaConfig() {
  await prisma.musholaConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      nama: 'Musholla Baitul Karim Darul Iman',
      alamat: 'Alamat belum diisi — update via /dev',
    },
  })
  console.log('Seeded: MusholaConfig (id=1)')
}

async function main() {
  await upsertUser('superadmin@example.com', 'Super Admin', true)
  await upsertUser('admin@example.com', 'Admin', false)
  await upsertUser('user@example.com', 'User', false)

  for (const email of SUPER_ADMIN_EMAILS) {
    const user = await prisma.user.findUnique({ where: { email } })
    if (user && !user.isSuperAdmin) {
      await prisma.user.update({ where: { email }, data: { isSuperAdmin: true } })
      console.log(`Promoted to SUPER_ADMIN: ${email}`)
    }
  }

  await seedKasKategori()
  await seedMusholaConfig()
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
