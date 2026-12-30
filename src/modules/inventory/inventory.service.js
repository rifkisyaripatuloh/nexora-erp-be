import { prisma } from '../../config/database.js';
import { generateReference } from '../../utils/codeGenerator.js';
import { badRequest } from '../../utils/errors.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

export async function listStocks(query) {
  const { page, limit, skip, search } = parsePagination(query, ['updatedAt', 'onHand'], 'updatedAt');
  const where = {};

  if (query.warehouseId) where.warehouseId = query.warehouseId;
  if (query.categoryId) where.product = { ...(where.product || {}), categoryId: query.categoryId };
  if (search) {
    where.product = {
      ...(where.product || {}),
      OR: [{ name: { contains: search } }, { sku: { contains: search } }],
    };
  }

  const allMatching = await prisma.inventoryStock.findMany({
    where,
    include: {
      warehouse: { select: { id: true, code: true, name: true } },
      product: {
        select: {
          id: true,
          sku: true,
          name: true,
          costPrice: true,
          reorderLevel: true,
          category: { select: { name: true } },
          unit: { select: { code: true } },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  let mapped = allMatching.map((s) => {
    const available = s.onHand - s.reserved;
    const costPrice = toNumber(s.product?.costPrice);
    return {
      id: s.id,
      warehouseId: s.warehouseId,
      warehouseName: s.warehouse?.name || null,
      productId: s.productId,
      sku: s.product?.sku || null,
      productName: s.product?.name || null,
      categoryName: s.product?.category?.name || null,
      unit: s.product?.unit?.code || null,
      onHand: s.onHand,
      reserved: s.reserved,
      available,
      reorderLevel: s.product?.reorderLevel ?? 0,
      costPrice,
      valuation: roundMoney(s.onHand * costPrice),
      isLowStock: available <= (s.product?.reorderLevel ?? 0),
    };
  });

  if (String(query.lowStockOnly).toLowerCase() === 'true') {
    mapped = mapped.filter((m) => m.isLowStock);
  }

  const total = mapped.length;
  const items = mapped.slice(skip, skip + limit);
  return { items, meta: { page, limit, total } };
}

export async function listMovements(query) {
  const { page, limit, skip, search } = parsePagination(query, ['createdAt'], 'createdAt');
  const where = {};

  if (query.warehouseId) where.warehouseId = query.warehouseId;
  if (query.productId) where.productId = query.productId;
  if (query.type && ['IN', 'OUT', 'TRANSFER', 'ADJUSTMENT'].includes(query.type)) {
    where.type = query.type;
  }
  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
    if (query.dateTo) {
      const end = new Date(query.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }
  if (search) {
    where.OR = [
      { reference: { contains: search } },
      { reason: { contains: search } },
      { product: { name: { contains: search } } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        warehouse: { select: { name: true, code: true } },
        product: { select: { sku: true, name: true } },
        creator: { select: { name: true } },
      },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  const items = rows.map((m) => ({
    id: m.id,
    reference: m.reference,
    type: m.type,
    warehouseId: m.warehouseId,
    warehouseName: m.warehouse?.name || null,
    productId: m.productId,
    sku: m.product?.sku || null,
    productName: m.product?.name || null,
    quantity: m.quantity,
    reason: m.reason,
    createdByName: m.creator?.name || null,
    createdAt: m.createdAt,
  }));

  return { items, meta: { page, limit, total } };
}

export async function createAdjustment(userId, data) {
  const { warehouseId, productId, type, quantity, reason } = data;
  const reference = data.reference || generateReference('ADJ');

  return prisma.$transaction(async (tx) => {
    const existing = await tx.inventoryStock.findUnique({
      where: { warehouseId_productId: { warehouseId, productId } },
    });

    const currentOnHand = existing?.onHand ?? 0;
    const currentReserved = existing?.reserved ?? 0;
    let nextOnHand = currentOnHand;

    if (type === 'IN') {
      nextOnHand = currentOnHand + quantity;
    } else if (type === 'OUT') {
      if (currentOnHand - currentReserved < quantity) {
        throw badRequest('Insufficient available stock', null, 'insufficientStock');
      }
      nextOnHand = currentOnHand - quantity;
    } else {
      // ADJUSTMENT sets onHand to the counted quantity
      nextOnHand = quantity;
    }

    const stock = await tx.inventoryStock.upsert({
      where: { warehouseId_productId: { warehouseId, productId } },
      update: { onHand: nextOnHand },
      create: { warehouseId, productId, onHand: nextOnHand, reserved: 0 },
    });

    const movement = await tx.stockMovement.create({
      data: {
        reference,
        type,
        warehouseId,
        productId,
        quantity,
        reason: reason || `Stock ${type}`,
        createdBy: userId,
      },
    });

    return { stock, movement };
  });
}

export async function transferStock(userId, data) {
  const { fromWarehouseId, toWarehouseId, productId, quantity, notes } = data;
  if (fromWarehouseId === toWarehouseId) {
    throw badRequest('Source and destination warehouses must differ', null, 'invalidTransfer');
  }

  const reference = generateReference('TRF');

  return prisma.$transaction(async (tx) => {
    const source = await tx.inventoryStock.findUnique({
      where: { warehouseId_productId: { warehouseId: fromWarehouseId, productId } },
    });

    const available = (source?.onHand ?? 0) - (source?.reserved ?? 0);
    if (available < quantity) {
      throw badRequest('Insufficient available stock', null, 'insufficientStock');
    }

    const updatedSource = await tx.inventoryStock.update({
      where: { warehouseId_productId: { warehouseId: fromWarehouseId, productId } },
      data: { onHand: { decrement: quantity } },
    });

    const updatedTarget = await tx.inventoryStock.upsert({
      where: { warehouseId_productId: { warehouseId: toWarehouseId, productId } },
      update: { onHand: { increment: quantity } },
      create: { warehouseId: toWarehouseId, productId, onHand: quantity, reserved: 0 },
    });

    const outMovement = await tx.stockMovement.create({
      data: {
        reference,
        type: 'TRANSFER',
        warehouseId: fromWarehouseId,
        productId,
        quantity: -quantity,
        reason: notes || `Transfer out to warehouse ${toWarehouseId}`,
        createdBy: userId,
      },
    });

    const inMovement = await tx.stockMovement.create({
      data: {
        reference,
        type: 'TRANSFER',
        warehouseId: toWarehouseId,
        productId,
        quantity,
        reason: notes || `Transfer in from warehouse ${fromWarehouseId}`,
        createdBy: userId,
      },
    });

    return { reference, source: updatedSource, target: updatedTarget, movements: [outMovement, inMovement] };
  });
}
