-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('LAKI_LAKI', 'PEREMPUAN');

-- CreateEnum
CREATE TYPE "StatusKK" AS ENUM ('KEPALA_KELUARGA', 'ANGGOTA_KELUARGA');

-- CreateEnum
CREATE TYPE "KasTipe" AS ENUM ('PEMASUKAN', 'PENGELUARAN');

-- CreateEnum
CREATE TYPE "ReguStatus" AS ENUM ('AKTIF', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "PengajianTipe" AS ENUM ('RUTIN', 'INSIDENTAL');

-- CreateEnum
CREATE TYPE "PengajianFrekuensi" AS ENUM ('MINGGUAN', 'DUA_MINGGUAN', 'BULANAN');

-- DropForeignKey
ALTER TABLE "ticket" DROP CONSTRAINT "ticket_assigneeId_fkey";

-- DropForeignKey
ALTER TABLE "ticket" DROP CONSTRAINT "ticket_reporterId_fkey";

-- DropForeignKey
ALTER TABLE "ticket_comment" DROP CONSTRAINT "ticket_comment_authorId_fkey";

-- DropForeignKey
ALTER TABLE "ticket_comment" DROP CONSTRAINT "ticket_comment_ticketId_fkey";

-- DropForeignKey
ALTER TABLE "ticket_evidence" DROP CONSTRAINT "ticket_evidence_ticketId_fkey";

-- AlterTable
ALTER TABLE "account" DROP COLUMN "password";

-- AlterTable
ALTER TABLE "audit_log" DROP COLUMN "detail",
ADD COLUMN     "metadata" JSONB;

-- AlterTable
ALTER TABLE "user" DROP COLUMN "password",
DROP COLUMN "role",
ADD COLUMN     "alamat" TEXT,
ADD COLUMN     "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "jabatanId" TEXT,
ADD COLUMN     "jenisKelamin" "Gender",
ADD COLUMN     "kecamatan" TEXT,
ADD COLUMN     "kelurahan" TEXT,
ADD COLUMN     "kepalaKeluargaRef" TEXT,
ADD COLUMN     "kota" TEXT,
ADD COLUMN     "nik" TEXT,
ADD COLUMN     "noHp" TEXT,
ADD COLUMN     "provinsi" TEXT,
ADD COLUMN     "rtRw" TEXT,
ADD COLUMN     "status" "RegistrationStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "statusKK" "StatusKK",
ADD COLUMN     "tempatLahir" TEXT,
ADD COLUMN     "tglLahir" TIMESTAMP(3);

-- DropTable
DROP TABLE "ticket";

-- DropTable
DROP TABLE "ticket_comment";

-- DropTable
DROP TABLE "ticket_evidence";

-- DropEnum
DROP TYPE "Role";

-- DropEnum
DROP TYPE "TicketPriority";

-- DropEnum
DROP TYPE "TicketStatus";

-- CreateTable
CREATE TABLE "jabatan" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "isKetuaUmum" BOOLEAN NOT NULL DEFAULT false,
    "permissions" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "jabatan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "musholla_config" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "nama" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "kelurahan" TEXT,
    "kecamatan" TEXT,
    "kota" TEXT,
    "provinsi" TEXT,
    "telepon" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "musholla_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kas_kategori" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" "KasTipe" NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kas_kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kas" (
    "id" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "tipe" "KasTipe" NOT NULL,
    "kategoriId" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "keterangan" TEXT NOT NULL,
    "buktiUrl" TEXT,
    "dicatatOlehId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regu" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "ketuaId" TEXT NOT NULL,
    "status" "ReguStatus" NOT NULL DEFAULT 'AKTIF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "regu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regu_member" (
    "id" TEXT NOT NULL,
    "reguId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "regu_member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "piket_schedule" (
    "id" TEXT NOT NULL,
    "reguId" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "jumlahHadir" INTEGER,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "piket_schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengajian" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" "PengajianTipe" NOT NULL,
    "frekuensi" "PengajianFrekuensi",
    "hari" TEXT,
    "tanggalMulai" TIMESTAMP(3) NOT NULL,
    "waktuMulai" TEXT NOT NULL,
    "waktuSelesai" TEXT NOT NULL,
    "ustadz" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL,
    "deskripsi" TEXT,
    "kapasitas" INTEGER,
    "posterUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pengajian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pengajian_peserta" (
    "id" TEXT NOT NULL,
    "pengajianId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pengajian_peserta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "jabatan_nama_key" ON "jabatan"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "kas_kategori_nama_tipe_key" ON "kas_kategori"("nama", "tipe");

-- CreateIndex
CREATE INDEX "kas_tanggal_idx" ON "kas"("tanggal");

-- CreateIndex
CREATE INDEX "kas_tipe_idx" ON "kas"("tipe");

-- CreateIndex
CREATE UNIQUE INDEX "regu_member_reguId_userId_key" ON "regu_member"("reguId", "userId");

-- CreateIndex
CREATE INDEX "piket_schedule_tanggal_idx" ON "piket_schedule"("tanggal");

-- CreateIndex
CREATE INDEX "pengajian_tanggalMulai_idx" ON "pengajian"("tanggalMulai");

-- CreateIndex
CREATE UNIQUE INDEX "pengajian_peserta_pengajianId_userId_key" ON "pengajian_peserta"("pengajianId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_nik_key" ON "user"("nik");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_jabatanId_fkey" FOREIGN KEY ("jabatanId") REFERENCES "jabatan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kas" ADD CONSTRAINT "kas_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "kas_kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kas" ADD CONSTRAINT "kas_dicatatOlehId_fkey" FOREIGN KEY ("dicatatOlehId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regu" ADD CONSTRAINT "regu_ketuaId_fkey" FOREIGN KEY ("ketuaId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regu_member" ADD CONSTRAINT "regu_member_reguId_fkey" FOREIGN KEY ("reguId") REFERENCES "regu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regu_member" ADD CONSTRAINT "regu_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piket_schedule" ADD CONSTRAINT "piket_schedule_reguId_fkey" FOREIGN KEY ("reguId") REFERENCES "regu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajian_peserta" ADD CONSTRAINT "pengajian_peserta_pengajianId_fkey" FOREIGN KEY ("pengajianId") REFERENCES "pengajian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pengajian_peserta" ADD CONSTRAINT "pengajian_peserta_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
