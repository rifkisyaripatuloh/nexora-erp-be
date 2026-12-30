import { prisma } from '../../config/database.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';

export async function getSalesReport({ dateFrom, dateTo }) {
  const where = { status: { not: 'CANCELLED' } };
  if (dateFrom || dateTo) {
    where.orderDate = {};
    if (dateFrom) where.orderDate.gte = new Date(dateFrom);
    if (dateTo) where.orderDate.lte = new Date(dateTo);
  }

  const orders = await prisma.salesOrder.findMany({
    where,
    include: { customer: { select: { name: true } } },
    orderBy: { orderDate: 'desc' },
  });

  const totalSales = roundMoney(orders.reduce((acc, o) => acc + toNumber(o.totalAmount), 0));
  const totalOrders = orders.length;
  const averageOrder = totalOrders > 0 ? roundMoney(totalSales / totalOrders) : 0;

  const items = orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customer?.name || null,
    orderDate: o.orderDate,
    subtotal: toNumber(o.subtotal),
    tax: toNumber(o.tax),
    totalAmount: toNumber(o.totalAmount),
    status: o.status,
  }));

  return { totalSales, totalOrders, averageOrder, items };
}

export async function getInventoryValuation({ warehouseId }) {
  const where = warehouseId ? { warehouseId } : {};
  const stocks = await prisma.inventoryStock.findMany({
    where,
    include: {
      warehouse: { select: { name: true } },
      product: { select: { sku: true, name: true, costPrice: true, unit: { select: { code: true } } } },
    },
  });

  let totalValuation = 0;
  let totalUnits = 0;
  const skuSet = new Set();

  const items = stocks.map((s) => {
    const unitCost = toNumber(s.product?.costPrice);
    const valuation = roundMoney(s.onHand * unitCost);
    totalValuation = roundMoney(totalValuation + valuation);
    totalUnits += s.onHand;
    if (s.product?.sku) skuSet.add(s.product.sku);

    return {
      warehouseName: s.warehouse?.name || null,
      sku: s.product?.sku || null,
      productName: s.product?.name || null,
      unit: s.product?.unit?.code || null,
      quantity: s.onHand,
      unitCost,
      valuation,
    };
  });

  return { totalValuation, totalSkus: skuSet.size, totalUnits, items };
}

export async function getProfitLoss({ dateFrom, dateTo }) {
  const journalWhere = { status: 'POSTED' };
  if (dateFrom || dateTo) {
    journalWhere.entryDate = {};
    if (dateFrom) journalWhere.entryDate.gte = new Date(dateFrom);
    if (dateTo) journalWhere.entryDate.lte = new Date(dateTo);
  }

  const lines = await prisma.journalLine.findMany({
    where: {
      journalEntry: journalWhere,
      account: { type: { in: ['REVENUE', 'EXPENSE'] } },
    },
    include: { account: true },
  });

  const revenueMap = new Map();
  const expenseMap = new Map();

  for (const line of lines) {
    const { account } = line;
    const debit = toNumber(line.debit);
    const credit = toNumber(line.credit);
    if (account.type === 'REVENUE') {
      const prev = revenueMap.get(account.code) || { code: account.code, name: account.name, amount: 0 };
      prev.amount = roundMoney(prev.amount + (credit - debit));
      revenueMap.set(account.code, prev);
    } else {
      const prev = expenseMap.get(account.code) || { code: account.code, name: account.name, amount: 0 };
      prev.amount = roundMoney(prev.amount + (debit - credit));
      expenseMap.set(account.code, prev);
    }
  }

  const revenues = Array.from(revenueMap.values());
  const expenses = Array.from(expenseMap.values());
  const totalRevenue = roundMoney(revenues.reduce((a, b) => a + b.amount, 0));
  const totalExpenses = roundMoney(expenses.reduce((a, b) => a + b.amount, 0));
  const netIncome = roundMoney(totalRevenue - totalExpenses);

  return { revenues, totalRevenue, expenses, totalExpenses, netIncome };
}

export async function getBalanceSheet() {
  const accounts = await prisma.account.findMany({
    where: { type: { in: ['ASSET', 'LIABILITY', 'EQUITY'] } },
    orderBy: { code: 'asc' },
  });

  const assets = [];
  const liabilities = [];
  const equity = [];

  for (const acc of accounts) {
    const entry = { code: acc.code, name: acc.name, balance: toNumber(acc.balance) };
    if (acc.type === 'ASSET') assets.push(entry);
    else if (acc.type === 'LIABILITY') liabilities.push(entry);
    else equity.push(entry);
  }

  return {
    assets,
    totalAssets: roundMoney(assets.reduce((a, b) => a + b.balance, 0)),
    liabilities,
    totalLiabilities: roundMoney(liabilities.reduce((a, b) => a + b.balance, 0)),
    equity,
    totalEquity: roundMoney(equity.reduce((a, b) => a + b.balance, 0)),
  };
}

export async function getTrialBalance({ dateFrom, dateTo }) {
  const journalWhere = { status: 'POSTED' };
  if (dateFrom || dateTo) {
    journalWhere.entryDate = {};
    if (dateFrom) journalWhere.entryDate.gte = new Date(dateFrom);
    if (dateTo) journalWhere.entryDate.lte = new Date(dateTo);
  }

  const [accounts, lines] = await Promise.all([
    prisma.account.findMany({ orderBy: { code: 'asc' } }),
    prisma.journalLine.findMany({ where: { journalEntry: journalWhere } }),
  ]);

  const map = new Map(
    accounts.map((a) => [a.id, { code: a.code, name: a.name, type: a.type, debit: 0, credit: 0 }])
  );

  for (const l of lines) {
    const entry = map.get(l.accountId);
    if (entry) {
      entry.debit = roundMoney(entry.debit + toNumber(l.debit));
      entry.credit = roundMoney(entry.credit + toNumber(l.credit));
    }
  }

  return { items: Array.from(map.values()) };
}

export async function getHrPayrollReport({ month, year }) {
  const where = {};
  if (month) where.month = Number(month);
  if (year) where.year = Number(year);

  const rows = await prisma.payroll.findMany({
    where,
    include: {
      employee: {
        select: {
          employeeCode: true,
          fullName: true,
          department: { select: { name: true } },
        },
      },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  });

  const items = rows.map((p) => ({
    id: p.id,
    employeeCode: p.employee?.employeeCode || null,
    employeeName: p.employee?.fullName || null,
    departmentName: p.employee?.department?.name || null,
    month: p.month,
    year: p.year,
    baseSalary: toNumber(p.baseSalary),
    allowances: toNumber(p.allowances),
    deductions: toNumber(p.deductions),
    netSalary: toNumber(p.netSalary),
    status: p.status,
    paidAt: p.paidAt,
  }));

  return { items };
}
