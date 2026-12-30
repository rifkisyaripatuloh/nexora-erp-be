import { prisma } from '../../config/database.js';
import { generateDocumentNumber } from '../../utils/codeGenerator.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { roundMoney, TAX_RATE, toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

function computeOrderTotals(items) {
  const normalizedItems = items.map((item) => {
    const qty = Number(item.quantity);
    const unitPrice = roundMoney(item.unitPrice);
    const lineTotal = roundMoney(qty * unitPrice);
    return { productId: item.productId, quantity: qty, unitPrice, lineTotal };
  });
  const subtotal = roundMoney(normalizedItems.reduce((acc, i) => acc + i.lineTotal, 0));
  const tax = roundMoney(subtotal * TAX_RATE);
  const totalAmount = roundMoney(subtotal + tax);
  return { normalizedItems, subtotal, tax, totalAmount };
}

function mapOrder(o) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    customerId: o.customerId,
    customerName: o.customer?.name || null,
    orderDate: o.orderDate,
    dueDate: o.dueDate,
    subtotal: toNumber(o.subtotal),
    tax: toNumber(o.tax),
    totalAmount: toNumber(o.totalAmount),
    status: o.status,
    notes: o.notes,
    items: (o.items || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.product?.name || null,
      sku: i.product?.sku || null,
      quantity: i.quantity,
      unitPrice: toNumber(i.unitPrice),
      lineTotal: toNumber(i.lineTotal),
    })),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

function mapInvoice(inv) {
  const totalAmount = toNumber(inv.totalAmount);
  const paidAmount = toNumber(inv.paidAmount);
  return {
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    salesOrderId: inv.salesOrderId,
    orderNumber: inv.salesOrder?.orderNumber || null,
    customerId: inv.customerId,
    customerName: inv.customer?.name || null,
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    totalAmount,
    paidAmount,
    balanceDue: roundMoney(totalAmount - paidAmount),
    status: inv.status,
    payments: (inv.payments || []).map((p) => ({ ...p, amount: toNumber(p.amount) })),
    createdAt: inv.createdAt,
    updatedAt: inv.updatedAt,
  };
}

export async function listOrders(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['orderNumber', 'orderDate', 'totalAmount', 'status', 'createdAt'],
    'createdAt'
  );
  const where = {};
  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { customer: { name: { contains: search } } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.customerId) where.customerId = query.customerId;

  const [rows, total] = await Promise.all([
    prisma.salesOrder.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    }),
    prisma.salesOrder.count({ where }),
  ]);

  return { items: rows.map(mapOrder), meta: { page, limit, total } };
}

export async function getOrderById(id) {
  const row = await prisma.salesOrder.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });
  if (!row) throw notFound('Sales order not found', 'notFound');
  return mapOrder(row);
}

export async function createOrder(userId, data) {
  const { normalizedItems, subtotal, tax, totalAmount } = computeOrderTotals(data.items);

  const created = await prisma.$transaction(async (tx) => {
    const orderNumber = await generateDocumentNumber(tx, 'salesOrder', 'orderNumber', 'SO');
    return tx.salesOrder.create({
      data: {
        orderNumber,
        customerId: data.customerId,
        orderDate: new Date(data.orderDate),
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        subtotal,
        tax,
        totalAmount,
        status: 'DRAFT',
        notes: data.notes ?? null,
        createdBy: userId,
        items: { create: normalizedItems },
      },
      include: {
        customer: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    });
  });

  return mapOrder(created);
}

export async function updateOrder(id, data) {
  const existing = await prisma.salesOrder.findUnique({ where: { id } });
  if (!existing) throw notFound('Sales order not found', 'notFound');
  if (existing.status !== 'DRAFT') {
    throw badRequest('Only DRAFT sales orders can be edited');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updateData = {};
    if (data.customerId) updateData.customerId = data.customerId;
    if (data.orderDate) updateData.orderDate = new Date(data.orderDate);
    if (data.dueDate !== undefined) updateData.dueDate = data.dueDate ? new Date(data.dueDate) : null;
    if (data.notes !== undefined) updateData.notes = data.notes;

    if (data.items) {
      const { normalizedItems, subtotal, tax, totalAmount } = computeOrderTotals(data.items);
      await tx.salesOrderItem.deleteMany({ where: { salesOrderId: id } });
      updateData.subtotal = subtotal;
      updateData.tax = tax;
      updateData.totalAmount = totalAmount;
      updateData.items = { create: normalizedItems };
    }

    return tx.salesOrder.update({
      where: { id },
      data: updateData,
      include: {
        customer: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    });
  });

  return mapOrder(updated);
}

const ALLOWED_SO_TRANSITIONS = {
  DRAFT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'INVOICED', 'CANCELLED'],
  SHIPPED: ['INVOICED', 'CANCELLED'],
  INVOICED: [],
  CANCELLED: [],
};

export async function updateOrderStatus(id, status) {
  const existing = await prisma.salesOrder.findUnique({ where: { id } });
  if (!existing) throw notFound('Sales order not found', 'notFound');

  const allowed = ALLOWED_SO_TRANSITIONS[existing.status] || [];
  if (!allowed.includes(status)) {
    throw badRequest(`Invalid status transition from ${existing.status} to ${status}`);
  }

  const updated = await prisma.salesOrder.update({
    where: { id },
    data: { status },
    include: {
      customer: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });
  return mapOrder(updated);
}

export async function listInvoices(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['invoiceNumber', 'issueDate', 'dueDate', 'totalAmount', 'status', 'createdAt'],
    'createdAt'
  );
  const where = {};
  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search } },
      { customer: { name: { contains: search } } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.customerId) where.customerId = query.customerId;

  const [rows, total] = await Promise.all([
    prisma.salesInvoice.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        customer: { select: { name: true } },
        salesOrder: { select: { orderNumber: true } },
        payments: true,
      },
    }),
    prisma.salesInvoice.count({ where }),
  ]);

  return { items: rows.map(mapInvoice), meta: { page, limit, total } };
}

export async function getInvoiceById(id) {
  const inv = await prisma.salesInvoice.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true } },
      salesOrder: { select: { orderNumber: true } },
      payments: { orderBy: { paymentDate: 'desc' } },
    },
  });
  if (!inv) throw notFound('Invoice not found', 'notFound');
  return mapInvoice(inv);
}

export async function createInvoice(data) {
  const created = await prisma.$transaction(async (tx) => {
    let totalAmount = roundMoney(data.totalAmount);
    if (data.salesOrderId) {
      const order = await tx.salesOrder.findUnique({ where: { id: data.salesOrderId } });
      if (!order) throw notFound('Sales order not found', 'notFound');
      totalAmount = toNumber(order.totalAmount);
    }

    const invoiceNumber = await generateDocumentNumber(tx, 'salesInvoice', 'invoiceNumber', 'INV');
    return tx.salesInvoice.create({
      data: {
        invoiceNumber,
        salesOrderId: data.salesOrderId || null,
        customerId: data.customerId,
        issueDate: new Date(data.issueDate),
        dueDate: new Date(data.dueDate),
        totalAmount,
        paidAmount: 0,
        status: 'UNPAID',
      },
      include: {
        customer: { select: { name: true } },
        salesOrder: { select: { orderNumber: true } },
        payments: true,
      },
    });
  });

  return mapInvoice(created);
}

export async function addPayment(invoiceId, data) {
  const amount = roundMoney(data.amount);

  return prisma.$transaction(async (tx) => {
    const invoice = await tx.salesInvoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) throw notFound('Invoice not found', 'notFound');
    if (invoice.status === 'CANCELLED') {
      throw badRequest('Cannot pay a cancelled invoice');
    }

    const total = toNumber(invoice.totalAmount);
    const paid = toNumber(invoice.paidAmount);
    const remaining = roundMoney(total - paid);

    if (amount > remaining) {
      throw badRequest('Payment amount exceeds remaining balance', null, 'paymentExceedsBalance');
    }

    const nextPaid = roundMoney(paid + amount);
    const nextStatus = nextPaid >= total ? 'PAID' : 'PARTIAL';

    const payment = await tx.salesPayment.create({
      data: {
        invoiceId,
        amount,
        paymentDate: new Date(data.paymentDate),
        paymentMethod: data.paymentMethod,
        reference: data.reference ?? null,
      },
    });

    const updatedInvoice = await tx.salesInvoice.update({
      where: { id: invoiceId },
      data: { paidAmount: nextPaid, status: nextStatus },
      include: {
        customer: { select: { name: true } },
        salesOrder: { select: { orderNumber: true } },
        payments: true,
      },
    });

    return {
      payment: { ...payment, amount: toNumber(payment.amount) },
      invoice: mapInvoice(updatedInvoice),
    };
  });
}
