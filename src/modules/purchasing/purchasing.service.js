import { prisma } from '../../config/database.js';
import { generateDocumentNumber } from '../../utils/codeGenerator.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

function computePoTotals(items) {
  const normalizedItems = items.map((item) => {
    const qty = Number(item.quantity);
    const unitPrice = roundMoney(item.unitPrice);
    const lineTotal = roundMoney(qty * unitPrice);
    return { productId: item.productId, quantity: qty, unitPrice, lineTotal };
  });
  const totalAmount = roundMoney(normalizedItems.reduce((acc, i) => acc + i.lineTotal, 0));
  return { normalizedItems, totalAmount };
}

function mapPo(po) {
  return {
    id: po.id,
    poNumber: po.poNumber,
    supplierId: po.supplierId,
    supplierName: po.supplier?.name || null,
    warehouseId: po.warehouseId,
    warehouseName: po.warehouse?.name || null,
    expectedDate: po.expectedDate,
    totalAmount: toNumber(po.totalAmount),
    status: po.status,
    notes: po.notes,
    items: (po.items || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.product?.name || null,
      sku: i.product?.sku || null,
      quantity: i.quantity,
      unitPrice: toNumber(i.unitPrice),
      lineTotal: toNumber(i.lineTotal),
    })),
    createdAt: po.createdAt,
    updatedAt: po.updatedAt,
  };
}

function mapBill(bill) {
  const totalAmount = toNumber(bill.totalAmount);
  const paidAmount = toNumber(bill.paidAmount);
  return {
    id: bill.id,
    billNumber: bill.billNumber,
    purchaseOrderId: bill.purchaseOrderId,
    poNumber: bill.purchaseOrder?.poNumber || null,
    supplierId: bill.supplierId,
    supplierName: bill.supplier?.name || null,
    dueDate: bill.dueDate,
    totalAmount,
    paidAmount,
    balanceDue: roundMoney(totalAmount - paidAmount),
    status: bill.status,
    payments: (bill.payments || []).map((p) => ({ ...p, amount: toNumber(p.amount) })),
    createdAt: bill.createdAt,
    updatedAt: bill.updatedAt,
  };
}

export async function listOrders(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['poNumber', 'expectedDate', 'totalAmount', 'status', 'createdAt'],
    'createdAt'
  );
  const where = {};
  if (search) {
    where.OR = [
      { poNumber: { contains: search } },
      { supplier: { name: { contains: search } } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.supplierId) where.supplierId = query.supplierId;

  const [rows, total] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        supplier: { select: { name: true } },
        warehouse: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    }),
    prisma.purchaseOrder.count({ where }),
  ]);

  return { items: rows.map(mapPo), meta: { page, limit, total } };
}

export async function getOrderById(id) {
  const row = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      supplier: { select: { name: true } },
      warehouse: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });
  if (!row) throw notFound('Purchase order not found', 'notFound');
  return mapPo(row);
}

export async function createOrder(userId, data) {
  const { normalizedItems, totalAmount } = computePoTotals(data.items);

  const created = await prisma.$transaction(async (tx) => {
    const poNumber = await generateDocumentNumber(tx, 'purchaseOrder', 'poNumber', 'PO');
    return tx.purchaseOrder.create({
      data: {
        poNumber,
        supplierId: data.supplierId,
        warehouseId: data.warehouseId,
        expectedDate: data.expectedDate ? new Date(data.expectedDate) : null,
        totalAmount,
        status: 'DRAFT',
        notes: data.notes ?? null,
        createdBy: userId,
        items: { create: normalizedItems },
      },
      include: {
        supplier: { select: { name: true } },
        warehouse: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    });
  });

  return mapPo(created);
}

export async function updateOrder(id, data) {
  const existing = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!existing) throw notFound('Purchase order not found', 'notFound');
  if (existing.status !== 'DRAFT') {
    throw badRequest('Only DRAFT purchase orders can be edited');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updateData = {};
    if (data.supplierId) updateData.supplierId = data.supplierId;
    if (data.warehouseId) updateData.warehouseId = data.warehouseId;
    if (data.expectedDate !== undefined) {
      updateData.expectedDate = data.expectedDate ? new Date(data.expectedDate) : null;
    }
    if (data.notes !== undefined) updateData.notes = data.notes;

    if (data.items) {
      const { normalizedItems, totalAmount } = computePoTotals(data.items);
      await tx.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
      updateData.totalAmount = totalAmount;
      updateData.items = { create: normalizedItems };
    }

    return tx.purchaseOrder.update({
      where: { id },
      data: updateData,
      include: {
        supplier: { select: { name: true } },
        warehouse: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    });
  });

  return mapPo(updated);
}

const ALLOWED_PO_TRANSITIONS = {
  DRAFT: ['APPROVED', 'CANCELLED'],
  APPROVED: ['RECEIVED', 'CANCELLED'],
  RECEIVED: [],
  CANCELLED: [],
};

export async function updateOrderStatus(id, status) {
  const existing = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!existing) throw notFound('Purchase order not found', 'notFound');

  const allowed = ALLOWED_PO_TRANSITIONS[existing.status] || [];
  if (!allowed.includes(status)) {
    throw badRequest(`Invalid status transition from ${existing.status} to ${status}`);
  }

  const updated = await prisma.purchaseOrder.update({
    where: { id },
    data: { status },
    include: {
      supplier: { select: { name: true } },
      warehouse: { select: { name: true } },
      items: { include: { product: { select: { name: true, sku: true } } } },
    },
  });
  return mapPo(updated);
}

export async function listReceipts(query) {
  const { page, limit, skip, search } = parsePagination(query, ['receivedDate', 'createdAt'], 'createdAt');
  const where = search ? { grnNumber: { contains: search } } : {};

  const [rows, total] = await Promise.all([
    prisma.goodsReceipt.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        purchaseOrder: { select: { poNumber: true } },
        supplier: { select: { name: true } },
        warehouse: { select: { name: true } },
      },
    }),
    prisma.goodsReceipt.count({ where }),
  ]);

  const items = rows.map((r) => ({
    id: r.id,
    grnNumber: r.grnNumber,
    purchaseOrderId: r.purchaseOrderId,
    poNumber: r.purchaseOrder?.poNumber || null,
    supplierId: r.supplierId,
    supplierName: r.supplier?.name || null,
    warehouseId: r.warehouseId,
    warehouseName: r.warehouse?.name || null,
    receivedDate: r.receivedDate,
    status: r.status,
    createdAt: r.createdAt,
  }));

  return { items, meta: { page, limit, total } };
}

export async function createReceipt(userId, data) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findUnique({
      where: { id: data.purchaseOrderId },
      include: { items: true },
    });
    if (!po) throw notFound('Purchase order not found', 'notFound');
    if (po.status !== 'APPROVED') {
      throw badRequest('Only APPROVED purchase orders can be received');
    }

    const grnNumber = await generateDocumentNumber(tx, 'goodsReceipt', 'grnNumber', 'GRN');

    const receipt = await tx.goodsReceipt.create({
      data: {
        grnNumber,
        purchaseOrderId: po.id,
        supplierId: po.supplierId,
        warehouseId: po.warehouseId,
        receivedDate: new Date(data.receivedDate),
        status: 'RECEIVED',
      },
    });

    // Automatically increment warehouse stock and record movements
    for (const item of po.items) {
      await tx.inventoryStock.upsert({
        where: {
          warehouseId_productId: {
            warehouseId: po.warehouseId,
            productId: item.productId,
          },
        },
        update: { onHand: { increment: item.quantity } },
        create: {
          warehouseId: po.warehouseId,
          productId: item.productId,
          onHand: item.quantity,
          reserved: 0,
        },
      });

      await tx.stockMovement.create({
        data: {
          reference: grnNumber,
          type: 'IN',
          warehouseId: po.warehouseId,
          productId: item.productId,
          quantity: item.quantity,
          reason: `Goods receipt from PO ${po.poNumber}`,
          createdBy: userId,
        },
      });
    }

    await tx.purchaseOrder.update({
      where: { id: po.id },
      data: { status: 'RECEIVED' },
    });

    return receipt;
  });
}

export async function listBills(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['billNumber', 'dueDate', 'totalAmount', 'status', 'createdAt'],
    'createdAt'
  );
  const where = {};
  if (search) {
    where.OR = [
      { billNumber: { contains: search } },
      { supplier: { name: { contains: search } } },
    ];
  }
  if (query.status) where.status = query.status;

  const [rows, total] = await Promise.all([
    prisma.vendorBill.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        supplier: { select: { name: true } },
        purchaseOrder: { select: { poNumber: true } },
        payments: true,
      },
    }),
    prisma.vendorBill.count({ where }),
  ]);

  return { items: rows.map(mapBill), meta: { page, limit, total } };
}

export async function createBill(data) {
  const created = await prisma.$transaction(async (tx) => {
    let totalAmount = roundMoney(data.totalAmount);
    if (data.purchaseOrderId) {
      const po = await tx.purchaseOrder.findUnique({ where: { id: data.purchaseOrderId } });
      if (!po) throw notFound('Purchase order not found', 'notFound');
      totalAmount = toNumber(po.totalAmount);
    }

    const billNumber = await generateDocumentNumber(tx, 'vendorBill', 'billNumber', 'BILL');
    return tx.vendorBill.create({
      data: {
        billNumber,
        purchaseOrderId: data.purchaseOrderId || null,
        supplierId: data.supplierId,
        dueDate: new Date(data.dueDate),
        totalAmount,
        paidAmount: 0,
        status: 'UNPAID',
      },
      include: {
        supplier: { select: { name: true } },
        purchaseOrder: { select: { poNumber: true } },
        payments: true,
      },
    });
  });

  return mapBill(created);
}

export async function addBillPayment(billId, data) {
  const amount = roundMoney(data.amount);

  return prisma.$transaction(async (tx) => {
    const bill = await tx.vendorBill.findUnique({ where: { id: billId } });
    if (!bill) throw notFound('Vendor bill not found', 'notFound');
    if (bill.status === 'CANCELLED') {
      throw badRequest('Cannot pay a cancelled bill');
    }

    const total = toNumber(bill.totalAmount);
    const paid = toNumber(bill.paidAmount);
    const remaining = roundMoney(total - paid);

    if (amount > remaining) {
      throw badRequest('Payment amount exceeds remaining balance', null, 'paymentExceedsBalance');
    }

    const nextPaid = roundMoney(paid + amount);
    const nextStatus = nextPaid >= total ? 'PAID' : 'PARTIAL';

    const payment = await tx.vendorBillPayment.create({
      data: {
        billId,
        amount,
        paymentDate: new Date(data.paymentDate),
        paymentMethod: data.paymentMethod,
        reference: data.reference ?? null,
      },
    });

    const updatedBill = await tx.vendorBill.update({
      where: { id: billId },
      data: { paidAmount: nextPaid, status: nextStatus },
      include: {
        supplier: { select: { name: true } },
        purchaseOrder: { select: { poNumber: true } },
        payments: true,
      },
    });

    return {
      payment: { ...payment, amount: toNumber(payment.amount) },
      bill: mapBill(updatedBill),
    };
  });
}
