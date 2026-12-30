import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { ALL_PERMISSIONS } from '../src/config/permissions.js';

const prisma = new PrismaClient();

const DEFAULT_COA = [
  { code: '1101', name: 'Kas', type: 'ASSET', description: 'Kas kecil dan kas operasional perusahaan' },
  { code: '1102', name: 'Bank', type: 'ASSET', description: 'Rekening bank utama perusahaan' },
  { code: '1103', name: 'Piutang Usaha', type: 'ASSET', description: 'Tagihan kepada pelanggan' },
  { code: '1104', name: 'Persediaan Barang', type: 'ASSET', description: 'Nilai stok persediaan di gudang' },
  { code: '1201', name: 'Peralatan & Aset Tetap', type: 'ASSET', description: 'Aset tetap operasional' },
  { code: '2101', name: 'Hutang Usaha', type: 'LIABILITY', description: 'Kewajiban kepada pemasok/vendor' },
  { code: '2102', name: 'Hutang Pajak (PPN)', type: 'LIABILITY', description: 'Kewajiban pajak pertambahan nilai' },
  { code: '3101', name: 'Modal Disetor', type: 'EQUITY', description: 'Modal awal dan setoran pemilik' },
  { code: '3102', name: 'Laba Ditahan', type: 'EQUITY', description: 'Akumulasi laba bersih periode sebelumnya' },
  { code: '4101', name: 'Penjualan', type: 'REVENUE', description: 'Pendapatan dari penjualan barang dan jasa' },
  { code: '4102', name: 'Pendapatan Lain-lain', type: 'REVENUE', description: 'Pendapatan non-operasional' },
  { code: '5101', name: 'Harga Pokok Penjualan', type: 'EXPENSE', description: 'Beban pokok barang yang terjual' },
  { code: '5201', name: 'Beban Gaji', type: 'EXPENSE', description: 'Beban gaji dan tunjangan karyawan' },
  { code: '5202', name: 'Beban Operasional', type: 'EXPENSE', description: 'Beban listrik, air, sewa, dan operasional kantor' },
];

async function main() {
  console.log('Seeding NEXORA ERP database...');

  // 1. Default Company
  const existingCompany = await prisma.company.findFirst();
  if (!existingCompany) {
    await prisma.company.create({
      data: {
        name: 'PT Nexora Nusantara ERP',
        taxId: '01.234.567.8-901.000',
        email: 'info@nexora.co.id',
        phone: '+62 21 5550 1234',
        address: 'Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan',
        currency: 'IDR',
        fiscalStartMonth: 1,
      },
    });
    console.log('Created default company.');
  }

  // 2. Default SUPER_ADMIN
  const adminEmail = 'admin@nexora.co.id';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'Super Admin',
      email: adminEmail,
      passwordHash,
      role: 'SUPER_ADMIN',
      department: 'Management',
      permissions: ALL_PERMISSIONS,
      status: 'ACTIVE',
    },
  });
  console.log(`Ensured SUPER_ADMIN user: ${adminEmail} (password: ${adminPassword})`);

  // 3. Default Chart of Accounts (Indonesia standard)
  for (const account of DEFAULT_COA) {
    await prisma.account.upsert({
      where: { code: account.code },
      update: {},
      create: account,
    });
  }
  console.log(`Ensured ${DEFAULT_COA.length} default COA accounts.`);

  console.log('Seeding completed.');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
