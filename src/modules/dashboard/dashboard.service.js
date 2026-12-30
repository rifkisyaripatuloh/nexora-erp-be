import { prisma } from '../../config/database.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export async function getSummary(period = 'monthly') {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [
    salesOrders,
    purchaseOrders,
    salesInvoices,
    vendorBills,
    stocks,
    employeesCount,
    pendingLeaves,
    pendingPOs,
    draftJournals,
    salesOrderItems,
    recentSOs,
    recentPOs,
  ] = await Promise.all([
    prisma.salesOrder.findMany({
      where: { status: { not: 'CANCELLED' }, orderDate: { gte: startOfYear } },
      select: { totalAmount: true, orderDate: true },
    }),
    prisma.purchaseOrder.findMany({
      where: { status: { not: 'CANCELLED' }, createdAt: { gte: startOfYear } },
      select: { totalAmount: true, createdAt: true },
    }),
    prisma.salesInvoice.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, paidAmount: true },
    }),
    prisma.vendorBill.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, paidAmount: true },
    }),
    prisma.inventoryStock.findMany({
      include: {
        product: { include: { category: true } },
        warehouse: true,
      },
    }),
    prisma.employee.count({ where: { status: 'ACTIVE' } }),
    prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
    prisma.purchaseOrder.count({ where: { status: 'DRAFT' } }),
    prisma.journalEntry.count({ where: { status: 'DRAFT' } }),
    prisma.salesOrderItem.findMany({
      include: { product: { include: { category: true } } },
    }),
    prisma.salesOrder.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { customer: { select: { name: true } } },
    }),
    prisma.purchaseOrder.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { supplier: { select: { name: true } } },
    }),
  ]);

  const totalRevenue = roundMoney(salesOrders.reduce((acc, s) => acc + toNumber(s.totalAmount), 0));
  const totalExpenses = roundMoney(purchaseOrders.reduce((acc, p) => acc + toNumber(p.totalAmount), 0));
  const netProfit = roundMoney(totalRevenue - totalExpenses);
  const totalReceivables = roundMoney(
    salesInvoices.reduce((acc, inv) => acc + (toNumber(inv.totalAmount) - toNumber(inv.paidAmount)), 0)
  );
  const totalPayables = roundMoney(
    vendorBills.reduce((acc, bill) => acc + (toNumber(bill.totalAmount) - toNumber(bill.paidAmount)), 0)
  );
  const inventoryValue = roundMoney(
    stocks.reduce((acc, st) => acc + st.onHand * toNumber(st.product?.costPrice), 0)
  );

  // Revenue vs Expense series (monthly buckets for current year)
  const monthlyMap = MONTH_LABELS.map((label) => ({ label, revenue: 0, expense: 0 }));
  for (const so of salesOrders) {
    const idx = new Date(so.orderDate).getMonth();
    if (monthlyMap[idx]) monthlyMap[idx].revenue = roundMoney(monthlyMap[idx].revenue + toNumber(so.totalAmount));
  }
  for (const po of purchaseOrders) {
    const idx = new Date(po.createdAt).getMonth();
    if (monthlyMap[idx]) monthlyMap[idx].expense = roundMoney(monthlyMap[idx].expense + toNumber(po.totalAmount));
  }

  let revenueExpenseSeries = monthlyMap;
  if (period === 'quarterly') {
    revenueExpenseSeries = [0, 1, 2, 3].map((q) => {
      const slice = monthlyMap.slice(q * 3, q * 3 + 3);
      return {
        label: `Q${q + 1}`,
        revenue: roundMoney(slice.reduce((a, b) => a + b.revenue, 0)),
        expense: roundMoney(slice.reduce((a, b) => a + b.expense, 0)),
      };
    });
  }

  // Sales by Category series
  const categoryTotals = new Map();
  for (const item of salesOrderItems) {
    const catName = item.product?.category?.name || 'Uncategorized';
    categoryTotals.set(catName, roundMoney((categoryTotals.get(catName) || 0) + toNumber(item.lineTotal)));
  }
  const salesCategorySeries = Array.from(categoryTotals.entries()).map(([category, value]) => ({
    category,
    value,
  }));

  // Low stock alerts
  const lowStockAlerts = stocks
    .filter((st) => st.onHand - st.reserved <= (st.product?.reorderLevel ?? 0))
    .slice(0, 10)
    .map((st) => ({
      id: st.id,
      productId: st.productId,
      sku: st.product?.sku,
      productName: st.product?.name,
      warehouseName: st.warehouse?.name,
      onHand: st.onHand,
      available: st.onHand - st.reserved,
      reorderLevel: st.product?.reorderLevel ?? 0,
    }));

  const pendingApprovals = [
    { type: 'LEAVE_REQUEST', label: 'Leave Requests', count: pendingLeaves },
    { type: 'PURCHASE_ORDER', label: 'Draft Purchase Orders', count: pendingPOs },
    { type: 'JOURNAL_ENTRY', label: 'Draft Journal Entries', count: draftJournals },
  ];

  const recentTransactions = [
    ...recentSOs.map((so) => ({
      id: so.id,
      type: 'SALES_ORDER',
      reference: so.orderNumber,
      party: so.customer?.name || '-',
      amount: toNumber(so.totalAmount),
      status: so.status,
      date: so.createdAt,
    })),
    ...recentPOs.map((po) => ({
      id: po.id,
      type: 'PURCHASE_ORDER',
      reference: po.poNumber,
      party: po.supplier?.name || '-',
      amount: toNumber(po.totalAmount),
      status: po.status,
      date: po.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

  return {
    kpis: {
      totalRevenue,
      totalExpenses,
      netProfit,
      totalReceivables,
      totalPayables,
      inventoryValue,
      activeEmployees: employeesCount,
      lowStockCount: lowStockAlerts.length,
    },
    revenueExpenseSeries,
    salesCategorySeries,
    lowStockAlerts,
    pendingApprovals,
    recentTransactions,
  };
}
