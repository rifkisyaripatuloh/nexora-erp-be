import { prisma } from '../../config/database.js';
import { notFound } from '../../utils/errors.js';
import { toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

function mapProduct(p) {
  const totalStock = Array.isArray(p.inventoryStocks)
    ? p.inventoryStocks.reduce((acc, s) => acc + s.onHand, 0)
    : 0;
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    categoryId: p.categoryId,
    categoryName: p.category?.name || null,
    unitId: p.unitId,
    unitName: p.unit?.code || p.unit?.name || null,
    costPrice: toNumber(p.costPrice),
    sellingPrice: toNumber(p.sellingPrice),
    reorderLevel: p.reorderLevel,
    totalStock,
    status: p.status,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function mapCustomer(c) {
  return { ...c, creditLimit: toNumber(c.creditLimit) };
}

// Generic CRUD factory for simple master entities
function createSimpleService(modelName, searchFields, allowedSortFields) {
  return {
    async list(query) {
      const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
        query,
        allowedSortFields,
        'createdAt'
      );
      const where = {};
      if (search) {
        where.OR = searchFields.map((f) => ({ [f]: { contains: search } }));
      }
      if (query.status && ['ACTIVE', 'INACTIVE'].includes(query.status)) {
        where.status = query.status;
      }

      const [items, total] = await Promise.all([
        prisma[modelName].findMany({ where, skip, take: limit, orderBy: { [sortBy]: sortOrder } }),
        prisma[modelName].count({ where }),
      ]);
      return { items, meta: { page, limit, total } };
    },
    async getById(id) {
      const row = await prisma[modelName].findUnique({ where: { id } });
      if (!row) throw notFound('Record not found', 'notFound');
      return row;
    },
    async create(data) {
      return prisma[modelName].create({ data });
    },
    async update(id, data) {
      return prisma[modelName].update({ where: { id }, data });
    },
    async remove(id) {
      await prisma[modelName].delete({ where: { id } });
      return { deleted: true, id };
    },
  };
}

export const categories = createSimpleService('category', ['code', 'name'], ['code', 'name', 'createdAt']);
export const units = createSimpleService('unit', ['code', 'name'], ['code', 'name', 'createdAt']);
export const suppliers = createSimpleService(
  'supplier',
  ['code', 'name', 'email', 'contactPerson'],
  ['code', 'name', 'status', 'createdAt']
);
export const warehouses = createSimpleService(
  'warehouse',
  ['code', 'name', 'location', 'manager'],
  ['code', 'name', 'capacity', 'status', 'createdAt']
);

const customerBase = createSimpleService(
  'customer',
  ['code', 'name', 'email', 'contactPerson'],
  ['code', 'name', 'creditLimit', 'status', 'createdAt']
);

export const customers = {
  async list(query) {
    const res = await customerBase.list(query);
    return { items: res.items.map(mapCustomer), meta: res.meta };
  },
  async getById(id) {
    return mapCustomer(await customerBase.getById(id));
  },
  async create(data) {
    return mapCustomer(await customerBase.create({ ...data, email: data.email || null }));
  },
  async update(id, data) {
    const payload = { ...data };
    if (payload.email === '') payload.email = null;
    return mapCustomer(await customerBase.update(id, payload));
  },
  remove: customerBase.remove,
};

export const products = {
  async list(query) {
    const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
      query,
      ['sku', 'name', 'costPrice', 'sellingPrice', 'status', 'createdAt'],
      'createdAt'
    );
    const where = {};
    if (search) {
      where.OR = [{ sku: { contains: search } }, { name: { contains: search } }];
    }
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.status && ['ACTIVE', 'INACTIVE'].includes(query.status)) where.status = query.status;

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: { select: { name: true } },
          unit: { select: { code: true, name: true } },
          inventoryStocks: { select: { onHand: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return { items: items.map(mapProduct), meta: { page, limit, total } };
  },
  async getById(id) {
    const p = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { name: true } },
        unit: { select: { code: true, name: true } },
        inventoryStocks: { select: { onHand: true } },
      },
    });
    if (!p) throw notFound('Product not found', 'notFound');
    return mapProduct(p);
  },
  async create(data) {
    const p = await prisma.product.create({
      data,
      include: {
        category: { select: { name: true } },
        unit: { select: { code: true, name: true } },
        inventoryStocks: { select: { onHand: true } },
      },
    });
    return mapProduct(p);
  },
  async update(id, data) {
    const p = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: { select: { name: true } },
        unit: { select: { code: true, name: true } },
        inventoryStocks: { select: { onHand: true } },
      },
    });
    return mapProduct(p);
  },
  async remove(id) {
    await prisma.product.delete({ where: { id } });
    return { deleted: true, id };
  },
};
