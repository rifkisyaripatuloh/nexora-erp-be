import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { ROLE_DEFAULT_PERMISSIONS } from '../src/config/permissions.js';

const prisma = new PrismaClient();
const roundMoney = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
const TAX_RATE = 0.11;

async function main() {
  console.log('Seeding realistic sample data for NEXORA ERP...');

  // 1. Additional Users (keep existing admin@nexora.co.id)
  const staffPasswordHash = await bcrypt.hash('Password123!', 10);
  const sampleUsers = [
    {
      name: 'Budi Santoso',
      email: 'manager@nexora.co.id',
      role: 'MANAGER',
      department: 'Manajemen',
    },
    {
      name: 'Siti Rahmawati',
      email: 'finance@nexora.co.id',
      role: 'FINANCE',
      department: 'Keuangan & Akuntansi',
    },
    {
      name: 'Andi Wijaya',
      email: 'inventory@nexora.co.id',
      role: 'INVENTORY',
      department: 'Gudang & Logistik',
    },
    {
      name: 'Dewi Lestari',
      email: 'hr@nexora.co.id',
      role: 'HR',
      department: 'SDM & Umum',
    },
  ];

  for (const u of sampleUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        ...u,
        passwordHash: staffPasswordHash,
        permissions: ROLE_DEFAULT_PERMISSIONS[u.role],
        status: 'ACTIVE',
      },
    });
  }
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@nexora.co.id' } });
  const creatorId = adminUser?.id ?? null;

  // 2. Categories (6)
  const categoriesData = [
    { code: 'CAT-ELK', name: 'Elektronik & Komputer', description: 'Laptop, monitor, PC desktop, dan perangkat keras' },
    { code: 'CAT-NET', name: 'Jaringan & Server', description: 'Router, switch, access point, dan rack server' },
    { code: 'CAT-OFF', name: 'Peralatan Kantor', description: 'Printer, scanner, proyektor, dan mesin kantor' },
    { code: 'CAT-FRN', name: 'Furnitur Kantor', description: 'Meja kerja, kursi ergonomis, dan lemari arsip' },
    { code: 'CAT-ACC', name: 'Aksesoris IT', description: 'Keyboard, mouse, kabel, docking station, dan webcam' },
    { code: 'CAT-CON', name: 'Bahan Habis Pakai', description: 'Tinta printer, toner, kertas HVS, dan perlengkapan harian' },
  ];
  const categories = {};
  for (const c of categoriesData) {
    categories[c.code] = await prisma.category.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }

  // 3. Units (5)
  const unitsData = [
    { code: 'PCS', name: 'Pieces', description: 'Satuan buah' },
    { code: 'UNIT', name: 'Unit', description: 'Satuan unit perangkat' },
    { code: 'BOX', name: 'Box / Kotak', description: 'Satuan dus atau kotak' },
    { code: 'SET', name: 'Set', description: 'Satuan paket/set' },
    { code: 'RIM', name: 'Rim', description: 'Satuan rim kertas (500 lembar)' },
  ];
  const units = {};
  for (const u of unitsData) {
    units[u.code] = await prisma.unit.upsert({
      where: { code: u.code },
      update: {},
      create: u,
    });
  }

  // 4. Warehouses (3)
  const warehousesData = [
    {
      code: 'WH-JKT',
      name: 'Gudang Utama Jakarta',
      location: 'Cakung, Jakarta Timur',
      manager: 'Andi Wijaya',
      capacity: 5000,
      address: 'Jl. Raya Cakung Cilincing Kav. 12, Jakarta Timur',
      status: 'ACTIVE',
    },
    {
      code: 'WH-SBY',
      name: 'Gudang Cabang Surabaya',
      location: 'Rungkut, Surabaya',
      manager: 'Hendra Gunawan',
      capacity: 3000,
      address: 'Kawasan Industri Rungkut Blok C-8, Surabaya',
      status: 'ACTIVE',
    },
    {
      code: 'WH-BDG',
      name: 'Gudang Distribusi Bandung',
      location: 'Gedebage, Bandung',
      manager: 'Rina Marlina',
      capacity: 2000,
      address: 'Jl. Soekarno-Hatta No. 415, Bandung',
      status: 'ACTIVE',
    },
  ];
  const warehouses = {};
  for (const w of warehousesData) {
    warehouses[w.code] = await prisma.warehouse.upsert({
      where: { code: w.code },
      update: {},
      create: w,
    });
  }

  // 5. Products (15)
  const productsData = [
    { sku: 'PRD-001', name: 'Laptop ThinkPad E14 Gen 5', cat: 'CAT-ELK', unit: 'UNIT', cost: 11500000, sell: 14250000, reorder: 10 },
    { sku: 'PRD-002', name: 'Monitor Dell 24" IPS FHD', cat: 'CAT-ELK', unit: 'UNIT', cost: 2400000, sell: 3150000, reorder: 15 },
    { sku: 'PRD-003', name: 'PC Desktop OptiPlex 7010', cat: 'CAT-ELK', unit: 'UNIT', cost: 9200000, sell: 11800000, reorder: 8 },
    { sku: 'PRD-004', name: 'Router MikroTik RB4011', cat: 'CAT-NET', unit: 'UNIT', cost: 2800000, sell: 3650000, reorder: 10 },
    { sku: 'PRD-005', name: 'Switch TP-Link 24-Port Gigabit', cat: 'CAT-NET', unit: 'UNIT', cost: 1650000, sell: 2250000, reorder: 12 },
    { sku: 'PRD-006', name: 'Access Point UniFi U6 Pro', cat: 'CAT-NET', unit: 'UNIT', cost: 2150000, sell: 2890000, reorder: 10 },
    { sku: 'PRD-007', name: 'Printer Epson EcoTank L3250', cat: 'CAT-OFF', unit: 'UNIT', cost: 2350000, sell: 2950000, reorder: 8 },
    { sku: 'PRD-008', name: 'Scanner Fujitsu ScanSnap iX1600', cat: 'CAT-OFF', unit: 'UNIT', cost: 6800000, sell: 8450000, reorder: 5 },
    { sku: 'PRD-009', name: 'Kursi Kerja Ergonomis Mesh', cat: 'CAT-FRN', unit: 'PCS', cost: 1450000, sell: 2100000, reorder: 10 },
    { sku: 'PRD-010', name: 'Meja Kerja Kantor 140x70cm', cat: 'CAT-FRN', unit: 'PCS', cost: 1200000, sell: 1750000, reorder: 8 },
    { sku: 'PRD-011', name: 'Keyboard Wireless Logitech MX', cat: 'CAT-ACC', unit: 'PCS', cost: 1150000, sell: 1550000, reorder: 15 },
    { sku: 'PRD-012', name: 'Mouse Wireless Logitech M720', cat: 'CAT-ACC', unit: 'PCS', cost: 420000, sell: 595000, reorder: 20 },
    { sku: 'PRD-013', name: 'Kabel LAN Cat6 Belden 305m', cat: 'CAT-ACC', unit: 'BOX', cost: 1450000, sell: 1950000, reorder: 10 },
    { sku: 'PRD-014', name: 'Toner HP 107A Black Original', cat: 'CAT-CON', unit: 'PCS', cost: 580000, sell: 790000, reorder: 15 },
    { sku: 'PRD-015', name: 'Kertas HVS A4 80gr Sinar Dunia', cat: 'CAT-CON', unit: 'RIM', cost: 48000, sell: 65000, reorder: 40 },
  ];
  const products = {};
  for (const p of productsData) {
    products[p.sku] = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        name: p.name,
        categoryId: categories[p.cat].id,
        unitId: units[p.unit].id,
        costPrice: p.cost,
        sellingPrice: p.sell,
        reorderLevel: p.reorder,
        status: 'ACTIVE',
      },
    });
  }

  // 6. Customers (8)
  const customersData = [
    { code: 'CUST-001', name: 'PT Maju Bersama Teknologi', cp: 'Rizky Pratama', email: 'procurement@majubersama.co.id', phone: '021-5551001', limit: 250000000, terms: 30, addr: 'Jakarta Selatan' },
    { code: 'CUST-002', name: 'CV Karya Mandiri Sejahtera', cp: 'Nina Kartika', email: 'purchasing@karyamandiri.id', phone: '022-7201122', limit: 150000000, terms: 30, addr: 'Bandung' },
    { code: 'CUST-003', name: 'PT Nusantara Logistik Abadi', cp: 'Darmawan Putra', email: 'admin@nusantaralog.co.id', phone: '031-8432211', limit: 300000000, terms: 45, addr: 'Surabaya' },
    { code: 'CUST-004', name: 'PT Sinar Harapan Digital', cp: 'Larasati Dewi', email: 'finance@sinarharapan.id', phone: '021-5790888', limit: 200000000, terms: 30, addr: 'Jakarta Pusat' },
    { code: 'CUST-005', name: 'PT Graha Medika Utama', cp: 'dr. Fajar Nugroho', email: 'logistik@grahamedika.co.id', phone: '024-3541199', limit: 180000000, terms: 30, addr: 'Semarang' },
    { code: 'CUST-006', name: 'CV Bintang Timur Solusi', cp: 'Taufik Hidayat', email: 'order@bintangtimur.id', phone: '0274-512345', limit: 100000000, terms: 14, addr: 'Yogyakarta' },
    { code: 'CUST-007', name: 'PT Mega Konstruksi Jaya', cp: 'Arif Rahman', email: 'ga@megakonstruksi.co.id', phone: '021-2901445', limit: 350000000, terms: 45, addr: 'Tangerang' },
    { code: 'CUST-008', name: 'PT Pelita Edukasi Indonesia', cp: 'Maya Sari', email: 'pengadaan@pelitaedukasi.ac.id', phone: '021-7882334', limit: 120000000, terms: 30, addr: 'Depok' },
  ];
  const customers = {};
  for (const c of customersData) {
    customers[c.code] = await prisma.customer.upsert({
      where: { code: c.code },
      update: {},
      create: {
        code: c.code,
        name: c.name,
        contactPerson: c.cp,
        email: c.email,
        phone: c.phone,
        creditLimit: c.limit,
        paymentTerms: c.terms,
        address: c.addr,
        status: 'ACTIVE',
      },
    });
  }

  // 7. Suppliers (6)
  const suppliersData = [
    { code: 'SUP-001', name: 'PT Distribusi Teknologi Indo', cp: 'Eko Prasetyo', email: 'sales@distek.co.id', phone: '021-6230111', terms: 30, addr: 'Mangga Dua, Jakarta' },
    { code: 'SUP-002', name: 'PT Jaringan Prima Sentosa', cp: 'Wulan Dari', email: 'b2b@jaringanprima.id', phone: '021-6120444', terms: 30, addr: 'Harco Glodok, Jakarta' },
    { code: 'SUP-003', name: 'CV Sumber Office Jaya', cp: 'Irfan Hakim', email: 'order@sumberoffice.id', phone: '022-4231888', terms: 14, addr: 'Bandung' },
    { code: 'SUP-004', name: 'PT Furni Karya Nusantara', cp: 'Surya Saputra', email: 'info@furnikarya.co.id', phone: '031-5349000', terms: 45, addr: 'Sidoarjo' },
    { code: 'SUP-005', name: 'PT Paperindo Makmur', cp: 'Ratna Puspita', email: 'sales@paperindo.co.id', phone: '021-8901222', terms: 30, addr: 'Bekasi' },
    { code: 'SUP-006', name: 'PT Solusi Imaging Global', cp: 'Agus Salim', email: 'partner@solusiimaging.id', phone: '021-5690333', terms: 30, addr: 'Jakarta Barat' },
  ];
  const suppliers = {};
  for (const s of suppliersData) {
    suppliers[s.code] = await prisma.supplier.upsert({
      where: { code: s.code },
      update: {},
      create: {
        code: s.code,
        name: s.name,
        contactPerson: s.cp,
        email: s.email,
        phone: s.phone,
        paymentTerms: s.terms,
        address: s.addr,
        status: 'ACTIVE',
      },
    });
  }

  // 8. Inventory Stocks (25 rows across 3 warehouses, including low stock items)
  const stockPlan = [
    { wh: 'WH-JKT', sku: 'PRD-001', onHand: 28, reserved: 4 },
    { wh: 'WH-JKT', sku: 'PRD-002', onHand: 45, reserved: 5 },
    { wh: 'WH-JKT', sku: 'PRD-003', onHand: 18, reserved: 2 },
    { wh: 'WH-JKT', sku: 'PRD-004', onHand: 6, reserved: 1 },  // LOW STOCK
    { wh: 'WH-JKT', sku: 'PRD-005', onHand: 24, reserved: 0 },
    { wh: 'WH-JKT', sku: 'PRD-006', onHand: 19, reserved: 2 },
    { wh: 'WH-JKT', sku: 'PRD-007', onHand: 5, reserved: 1 },  // LOW STOCK
    { wh: 'WH-JKT', sku: 'PRD-008', onHand: 9, reserved: 0 },
    { wh: 'WH-JKT', sku: 'PRD-009', onHand: 32, reserved: 4 },
    { wh: 'WH-JKT', sku: 'PRD-010', onHand: 20, reserved: 0 },
    { wh: 'WH-JKT', sku: 'PRD-011', onHand: 35, reserved: 3 },
    { wh: 'WH-JKT', sku: 'PRD-012', onHand: 52, reserved: 5 },
    { wh: 'WH-JKT', sku: 'PRD-013', onHand: 8, reserved: 2 },  // LOW STOCK
    { wh: 'WH-JKT', sku: 'PRD-014', onHand: 12, reserved: 2 }, // LOW STOCK
    { wh: 'WH-JKT', sku: 'PRD-015', onHand: 180, reserved: 20 },
    { wh: 'WH-SBY', sku: 'PRD-001', onHand: 12, reserved: 2 },
    { wh: 'WH-SBY', sku: 'PRD-002', onHand: 20, reserved: 0 },
    { wh: 'WH-SBY', sku: 'PRD-004', onHand: 14, reserved: 0 },
    { wh: 'WH-SBY', sku: 'PRD-009', onHand: 18, reserved: 2 },
    { wh: 'WH-SBY', sku: 'PRD-015', onHand: 95, reserved: 10 },
    { wh: 'WH-BDG', sku: 'PRD-001', onHand: 8, reserved: 1 },  // LOW STOCK
    { wh: 'WH-BDG', sku: 'PRD-005', onHand: 15, reserved: 0 },
    { wh: 'WH-BDG', sku: 'PRD-007', onHand: 11, reserved: 0 },
    { wh: 'WH-BDG', sku: 'PRD-011', onHand: 22, reserved: 0 },
    { wh: 'WH-BDG', sku: 'PRD-015', onHand: 32, reserved: 5 }, // LOW STOCK
  ];

  for (const st of stockPlan) {
    await prisma.inventoryStock.upsert({
      where: {
        warehouseId_productId: {
          warehouseId: warehouses[st.wh].id,
          productId: products[st.sku].id,
        },
      },
      update: {},
      create: {
        warehouseId: warehouses[st.wh].id,
        productId: products[st.sku].id,
        onHand: st.onHand,
        reserved: st.reserved,
      },
    });
  }

  // Only insert movements/transactions/journals once so re-runs stay clean
  const existingSO = await prisma.salesOrder.count();
  if (existingSO === 0) {
    // Stock Movements (8)
    const movements = [
      { ref: 'GRN-202612-0001', type: 'IN', wh: 'WH-JKT', sku: 'PRD-001', qty: 30, reason: 'Penerimaan PO dari PT Distribusi Teknologi Indo' },
      { ref: 'GRN-202612-0002', type: 'IN', wh: 'WH-JKT', sku: 'PRD-002', qty: 50, reason: 'Restock monitor kuartal IV' },
      { ref: 'TRF-202612-0001', type: 'TRANSFER', wh: 'WH-JKT', sku: 'PRD-001', qty: -10, reason: 'Transfer ke Gudang Surabaya' },
      { ref: 'TRF-202612-0001', type: 'TRANSFER', wh: 'WH-SBY', sku: 'PRD-001', qty: 10, reason: 'Transfer masuk dari Gudang Jakarta' },
      { ref: 'SO-202612-0001', type: 'OUT', wh: 'WH-JKT', sku: 'PRD-002', qty: 5, reason: 'Pengiriman pesanan PT Maju Bersama' },
      { ref: 'ADJ-202612-0001', type: 'ADJUSTMENT', wh: 'WH-JKT', sku: 'PRD-014', qty: 12, reason: 'Hasil stock opname akhir bulan' },
      { ref: 'GRN-202612-0003', type: 'IN', wh: 'WH-SBY', sku: 'PRD-015', qty: 100, reason: 'Penerimaan kertas HVS' },
      { ref: 'SO-202612-0002', type: 'OUT', wh: 'WH-BDG', sku: 'PRD-015', qty: 20, reason: 'Pengiriman ke CV Karya Mandiri' },
    ];
    for (const m of movements) {
      await prisma.stockMovement.create({
        data: {
          reference: m.ref,
          type: m.type,
          warehouseId: warehouses[m.wh].id,
          productId: products[m.sku].id,
          quantity: m.qty,
          reason: m.reason,
          createdBy: creatorId,
        },
      });
    }

    // 9. Sales Orders (8) + Invoices (5) + Payments
    const soPlan = [
      { no: 'SO-202607-0001', cust: 'CUST-001', date: '2026-07-14', status: 'INVOICED', items: [{ sku: 'PRD-001', qty: 3 }, { sku: 'PRD-002', qty: 3 }] },
      { no: 'SO-202608-0001', cust: 'CUST-003', date: '2026-08-20', status: 'INVOICED', items: [{ sku: 'PRD-003', qty: 4 }, { sku: 'PRD-005', qty: 4 }] },
      { no: 'SO-202609-0001', cust: 'CUST-004', date: '2026-09-10', status: 'INVOICED', items: [{ sku: 'PRD-008', qty: 2 }, { sku: 'PRD-007', qty: 3 }] },
      { no: 'SO-202610-0001', cust: 'CUST-002', date: '2026-10-18', status: 'INVOICED', items: [{ sku: 'PRD-009', qty: 10 }, { sku: 'PRD-010', qty: 5 }] },
      { no: 'SO-202611-0001', cust: 'CUST-005', date: '2026-11-09', status: 'INVOICED', items: [{ sku: 'PRD-001', qty: 2 }, { sku: 'PRD-011', qty: 4 }] },
      { no: 'SO-202612-0001', cust: 'CUST-007', date: '2026-12-03', status: 'SHIPPED', items: [{ sku: 'PRD-004', qty: 3 }, { sku: 'PRD-006', qty: 4 }] },
      { no: 'SO-202612-0002', cust: 'CUST-006', date: '2026-12-12', status: 'CONFIRMED', items: [{ sku: 'PRD-012', qty: 10 }, { sku: 'PRD-015', qty: 30 }] },
      { no: 'SO-202612-0003', cust: 'CUST-008', date: '2026-12-20', status: 'DRAFT', items: [{ sku: 'PRD-002', qty: 6 }, { sku: 'PRD-014', qty: 5 }] },
    ];

    const createdSOs = [];
    for (const s of soPlan) {
      const items = s.items.map((it) => {
        const unitPrice = Number(products[it.sku].sellingPrice);
        return { productId: products[it.sku].id, quantity: it.qty, unitPrice, lineTotal: roundMoney(it.qty * unitPrice) };
      });
      const subtotal = roundMoney(items.reduce((a, b) => a + b.lineTotal, 0));
      const tax = roundMoney(subtotal * TAX_RATE);
      const totalAmount = roundMoney(subtotal + tax);
      const orderDate = new Date(s.date);
      const dueDate = new Date(orderDate.getTime() + 30 * 86400000);

      const so = await prisma.salesOrder.create({
        data: {
          orderNumber: s.no,
          customerId: customers[s.cust].id,
          orderDate,
          dueDate,
          subtotal,
          tax,
          totalAmount,
          status: s.status,
          notes: `Pesanan penjualan ${s.cust}`,
          createdBy: creatorId,
          items: { create: items },
        },
      });
      createdSOs.push(so);
    }

    // Invoices for first 5 SOs
    const invConfigs = [
      { soIdx: 0, no: 'INV-202607-0001', status: 'PAID', paidRatio: 1, method: 'BANK_TRANSFER' },
      { soIdx: 1, no: 'INV-202608-0001', status: 'PAID', paidRatio: 1, method: 'BANK_TRANSFER' },
      { soIdx: 2, no: 'INV-202609-0001', status: 'PARTIAL', paidRatio: 0.5, method: 'GIRO' },
      { soIdx: 3, no: 'INV-202610-0001', status: 'OVERDUE', paidRatio: 0, method: null },
      { soIdx: 4, no: 'INV-202611-0001', status: 'UNPAID', paidRatio: 0, method: null },
    ];
    for (const ic of invConfigs) {
      const so = createdSOs[ic.soIdx];
      const total = Number(so.totalAmount);
      const paid = roundMoney(total * ic.paidRatio);
      const inv = await prisma.salesInvoice.create({
        data: {
          invoiceNumber: ic.no,
          salesOrderId: so.id,
          customerId: so.customerId,
          issueDate: so.orderDate,
          dueDate: so.dueDate,
          totalAmount: total,
          paidAmount: paid,
          status: ic.status,
        },
      });
      if (paid > 0) {
        await prisma.salesPayment.create({
          data: {
            invoiceId: inv.id,
            amount: paid,
            paymentDate: new Date(so.orderDate.getTime() + 7 * 86400000),
            paymentMethod: ic.method,
            reference: `PAY-${ic.no}`,
          },
        });
      }
    }

    // 10. Purchase Orders (6) + Goods Receipts (3) + Vendor Bills (3)
    const poPlan = [
      { no: 'PO-202607-0001', sup: 'SUP-001', wh: 'WH-JKT', date: '2026-07-05', status: 'RECEIVED', items: [{ sku: 'PRD-001', qty: 5 }, { sku: 'PRD-002', qty: 10 }] },
      { no: 'PO-202608-0001', sup: 'SUP-002', wh: 'WH-JKT', date: '2026-08-10', status: 'RECEIVED', items: [{ sku: 'PRD-004', qty: 6 }, { sku: 'PRD-005', qty: 10 }] },
      { no: 'PO-202610-0001', sup: 'SUP-004', wh: 'WH-SBY', date: '2026-10-02', status: 'RECEIVED', items: [{ sku: 'PRD-009', qty: 12 }, { sku: 'PRD-010', qty: 8 }] },
      { no: 'PO-202611-0001', sup: 'SUP-005', wh: 'WH-JKT', date: '2026-11-18', status: 'APPROVED', items: [{ sku: 'PRD-015', qty: 100 }] },
      { no: 'PO-202612-0001', sup: 'SUP-003', wh: 'WH-BDG', date: '2026-12-08', status: 'APPROVED', items: [{ sku: 'PRD-014', qty: 20 }] },
      { no: 'PO-202612-0002', sup: 'SUP-006', wh: 'WH-JKT', date: '2026-12-21', status: 'DRAFT', items: [{ sku: 'PRD-007', qty: 6 }] },
    ];
    for (let idx = 0; idx < poPlan.length; idx++) {
      const p = poPlan[idx];
      const items = p.items.map((it) => {
        const unitPrice = Number(products[it.sku].costPrice);
        return { productId: products[it.sku].id, quantity: it.qty, unitPrice, lineTotal: roundMoney(it.qty * unitPrice) };
      });
      const totalAmount = roundMoney(items.reduce((a, b) => a + b.lineTotal, 0));
      const poDate = new Date(p.date);
      const po = await prisma.purchaseOrder.create({
        data: {
          poNumber: p.no,
          supplierId: suppliers[p.sup].id,
          warehouseId: warehouses[p.wh].id,
          expectedDate: new Date(poDate.getTime() + 10 * 86400000),
          totalAmount,
          status: p.status,
          notes: `Purchase order ke ${p.sup}`,
          createdBy: creatorId,
          createdAt: poDate,
          items: { create: items },
        },
      });
      if (p.status === 'RECEIVED') {
        await prisma.goodsReceipt.create({
          data: {
            grnNumber: `GRN-2026${String(poDate.getMonth() + 1).padStart(2, '0')}-000${idx + 1}`,
            purchaseOrderId: po.id,
            supplierId: po.supplierId,
            warehouseId: po.warehouseId,
            receivedDate: new Date(poDate.getTime() + 5 * 86400000),
            status: 'RECEIVED',
          },
        });
        const billPaid = idx === 0 ? totalAmount : idx === 1 ? roundMoney(totalAmount * 0.5) : 0;
        const billStatus = idx === 0 ? 'PAID' : idx === 1 ? 'PARTIAL' : 'UNPAID';
        const bill = await prisma.vendorBill.create({
          data: {
            billNumber: `BILL-2026${String(poDate.getMonth() + 1).padStart(2, '0')}-000${idx + 1}`,
            purchaseOrderId: po.id,
            supplierId: po.supplierId,
            dueDate: new Date(poDate.getTime() + 30 * 86400000),
            totalAmount,
            paidAmount: billPaid,
            status: billStatus,
          },
        });
        if (billPaid > 0) {
          await prisma.vendorBillPayment.create({
            data: {
              billId: bill.id,
              amount: billPaid,
              paymentDate: new Date(poDate.getTime() + 14 * 86400000),
              paymentMethod: 'BANK_TRANSFER',
              reference: `BPAY-${bill.billNumber}`,
            },
          });
        }
      }
    }
  }

  // 11. Journal Entries (5 balanced journals) + update COA balances if none exist
  const existingJournals = await prisma.journalEntry.count();
  if (existingJournals === 0) {
    const allAccs = await prisma.account.findMany();
    const accByCode = Object.fromEntries(allAccs.map((a) => [a.code, a]));

    const journalsPlan = [
      {
        no: 'JRN-202601-0001',
        date: '2026-01-05',
        ref: 'CAP-2026',
        desc: 'Setoran modal awal perusahaan ke rekening bank',
        status: 'POSTED',
        lines: [
          { code: '1102', debit: 500000000, credit: 0 },
          { code: '3101', debit: 0, credit: 500000000 },
        ],
      },
      {
        no: 'JRN-202607-0001',
        date: '2026-07-15',
        ref: 'INV-202607-0001',
        desc: 'Pendapatan penjualan dan PPN keluaran',
        status: 'POSTED',
        lines: [
          { code: '1102', debit: 120000000, credit: 0 },
          { code: '4101', debit: 0, credit: 108108108 },
          { code: '2102', debit: 0, credit: 11891892 },
        ],
      },
      {
        no: 'JRN-202608-0001',
        date: '2026-08-25',
        ref: 'PO-202608-0001',
        desc: 'Pembelian persediaan barang secara kredit',
        status: 'POSTED',
        lines: [
          { code: '1104', debit: 65000000, credit: 0 },
          { code: '2101', debit: 0, credit: 65000000 },
        ],
      },
      {
        no: 'JRN-202611-0001',
        date: '2026-11-30',
        ref: 'PAY-NOV-2026',
        desc: 'Pembayaran gaji karyawan bulan November 2026',
        status: 'POSTED',
        lines: [
          { code: '5201', debit: 42000000, credit: 0 },
          { code: '1102', debit: 0, credit: 42000000 },
        ],
      },
      {
        no: 'JRN-202612-0001',
        date: '2026-12-18',
        ref: 'OPR-DES-2026',
        desc: 'Beban operasional listrik, internet, dan sewa kantor',
        status: 'DRAFT',
        lines: [
          { code: '5202', debit: 12500000, credit: 0 },
          { code: '1101', debit: 0, credit: 12500000 },
        ],
      },
    ];

    for (const j of journalsPlan) {
      const totalDebit = roundMoney(j.lines.reduce((a, l) => a + l.debit, 0));
      const totalCredit = roundMoney(j.lines.reduce((a, l) => a + l.credit, 0));
      await prisma.journalEntry.create({
        data: {
          journalNumber: j.no,
          entryDate: new Date(j.date),
          reference: j.ref,
          description: j.desc,
          totalDebit,
          totalCredit,
          status: j.status,
          postedAt: j.status === 'POSTED' ? new Date(j.date) : null,
          createdBy: creatorId,
          lines: {
            create: j.lines.map((l) => ({
              accountId: accByCode[l.code].id,
              debit: l.debit,
              credit: l.credit,
            })),
          },
        },
      });

      if (j.status === 'POSTED') {
        for (const l of j.lines) {
          const acc = accByCode[l.code];
          const isDebitNormal = acc.type === 'ASSET' || acc.type === 'EXPENSE';
          const delta = isDebitNormal ? l.debit - l.credit : l.credit - l.debit;
          await prisma.account.update({
            where: { id: acc.id },
            data: { balance: { increment: delta } },
          });
        }
      }
    }
  }

  // 12. Departments (5)
  const deptsData = [
    { code: 'DEP-MGT', name: 'Manajemen', description: 'Direksi dan manajemen eksekutif' },
    { code: 'DEP-FIN', name: 'Keuangan & Akuntansi', description: 'Akuntansi, pajak, dan treasury' },
    { code: 'DEP-SLS', name: 'Penjualan & Pemasaran', description: 'Tim sales B2B dan marketing' },
    { code: 'DEP-LOG', name: 'Gudang & Logistik', description: 'Pengelolaan stok dan pengiriman' },
    { code: 'DEP-HRD', name: 'SDM & Umum', description: 'HRD, rekrutmen, dan general affairs' },
  ];
  const depts = {};
  for (const d of deptsData) {
    depts[d.code] = await prisma.department.upsert({
      where: { code: d.code },
      update: {},
      create: d,
    });
  }

  // 13. Employees (10)
  const employeesData = [
    { code: 'EMP-001', name: 'Budi Santoso', email: 'budi@nexora.co.id', phone: '081211110001', dept: 'DEP-MGT', pos: 'Operations Manager', join: '2022-01-10', salary: 18000000 },
    { code: 'EMP-002', name: 'Siti Rahmawati', email: 'siti@nexora.co.id', phone: '081211110002', dept: 'DEP-FIN', pos: 'Finance Lead', join: '2022-03-15', salary: 14500000 },
    { code: 'EMP-003', name: 'Andi Wijaya', email: 'andi@nexora.co.id', phone: '081211110003', dept: 'DEP-LOG', pos: 'Warehouse Supervisor', join: '2022-06-01', salary: 9500000 },
    { code: 'EMP-004', name: 'Dewi Lestari', email: 'dewi@nexora.co.id', phone: '081211110004', dept: 'DEP-HRD', pos: 'HR Specialist', join: '2023-02-01', salary: 10500000 },
    { code: 'EMP-005', name: 'Reza Mahendra', email: 'reza@nexora.co.id', phone: '081211110005', dept: 'DEP-SLS', pos: 'Account Executive', join: '2023-04-12', salary: 8500000 },
    { code: 'EMP-006', name: 'Putri Ayu', email: 'putri@nexora.co.id', phone: '081211110006', dept: 'DEP-FIN', pos: 'Accounting Staff', join: '2023-07-01', salary: 7200000 },
    { code: 'EMP-007', name: 'Dimas Kurniawan', email: 'dimas@nexora.co.id', phone: '081211110007', dept: 'DEP-LOG', pos: 'Staff Gudang', join: '2023-09-18', salary: 5600000 },
    { code: 'EMP-008', name: 'Nadia Safitri', email: 'nadia@nexora.co.id', phone: '081211110008', dept: 'DEP-SLS', pos: 'Sales Admin', join: '2024-01-08', salary: 6200000 },
    { code: 'EMP-009', name: 'Bagus Pratama', email: 'bagus@nexora.co.id', phone: '081211110009', dept: 'DEP-LOG', pos: 'Driver & Kurir', join: '2024-03-20', salary: 5200000 },
    { code: 'EMP-010', name: 'Intan Permata', email: 'intan@nexora.co.id', phone: '081211110010', dept: 'DEP-HRD', pos: 'General Affairs Staff', join: '2024-08-05', salary: 6000000 },
  ];
  const employees = [];
  for (const e of employeesData) {
    const emp = await prisma.employee.upsert({
      where: { employeeCode: e.code },
      update: {},
      create: {
        employeeCode: e.code,
        fullName: e.name,
        email: e.email,
        phone: e.phone,
        departmentId: depts[e.dept].id,
        position: e.pos,
        joinDate: new Date(e.join),
        baseSalary: e.salary,
        status: 'ACTIVE',
      },
    });
    employees.push(emp);
  }

  // 14. Attendances (10 for today + 10 for yesterday = 20)
  const attDates = ['2026-12-23', '2026-12-24'];
  for (const d of attDates) {
    for (let i = 0; i < employees.length; i++) {
      const status = i === 6 && d === '2026-12-24' ? 'LATE' : i === 9 && d === '2026-12-23' ? 'LEAVE' : 'PRESENT';
      await prisma.attendance.upsert({
        where: { employeeId_date: { employeeId: employees[i].id, date: new Date(d) } },
        update: {},
        create: {
          employeeId: employees[i].id,
          date: new Date(d),
          checkIn: status === 'LEAVE' ? null : status === 'LATE' ? '09:15' : '08:02',
          checkOut: status === 'LEAVE' ? null : '17:05',
          status,
          notes: status === 'LATE' ? 'Macet di jalan' : status === 'LEAVE' ? 'Cuti tahunan' : null,
        },
      });
    }
  }

  // 15. Leave Requests (4)
  const existingLeaves = await prisma.leaveRequest.count();
  if (existingLeaves === 0) {
    const leaves = [
      { empIdx: 9, type: 'ANNUAL', start: '2026-12-23', end: '2026-12-23', reason: 'Keperluan keluarga', status: 'APPROVED', note: 'Disetujui' },
      { empIdx: 4, type: 'ANNUAL', start: '2026-12-29', end: '2026-12-30', reason: 'Cuti akhir tahun', status: 'PENDING', note: null },
      { empIdx: 7, type: 'SICK', start: '2026-12-15', end: '2026-12-16', reason: 'Demam (surat dokter terlampir)', status: 'APPROVED', note: 'Semoga lekas sembuh' },
      { empIdx: 6, type: 'UNPAID', start: '2027-01-04', end: '2027-01-05', reason: 'Urusan pribadi', status: 'PENDING', note: null },
    ];
    for (const l of leaves) {
      await prisma.leaveRequest.create({
        data: {
          employeeId: employees[l.empIdx].id,
          leaveType: l.type,
          startDate: new Date(l.start),
          endDate: new Date(l.end),
          reason: l.reason,
          status: l.status,
          decisionNote: l.note,
          decidedBy: l.status === 'PENDING' ? null : creatorId,
        },
      });
    }
  }

  // 16. Payrolls (10 for November 2026 PAID + 10 for December 2026 PENDING)
  for (const period of [
    { month: 11, year: 2026, status: 'PAID', paidAt: new Date('2026-11-28') },
    { month: 12, year: 2026, status: 'PENDING', paidAt: null },
  ]) {
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      const baseSalary = Number(emp.baseSalary);
      const allowances = i < 4 ? 1500000 : 750000;
      const deductions = roundMoney(baseSalary * 0.03);
      const netSalary = roundMoney(baseSalary + allowances - deductions);

      await prisma.payroll.upsert({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month: period.month,
            year: period.year,
          },
        },
        update: {},
        create: {
          employeeId: emp.id,
          month: period.month,
          year: period.year,
          baseSalary,
          allowances,
          deductions,
          netSalary,
          status: period.status,
          paidAt: period.paidAt,
        },
      });
    }
  }

  console.log('Realistic sample data seeding completed successfully!');
}

main()
  .catch((err) => {
    console.error('Sample seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
