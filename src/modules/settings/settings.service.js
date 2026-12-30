import bcrypt from 'bcryptjs';
import { prisma } from '../../config/database.js';
import { ROLE_DEFAULT_PERMISSIONS } from '../../config/permissions.js';
import { notFound } from '../../utils/errors.js';
import { parsePagination } from '../../utils/pagination.js';

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  department: true,
  permissions: true,
  status: true,
  avatar: true,
  createdAt: true,
  updatedAt: true,
};

export async function getCompany() {
  const company = await prisma.company.findFirst();
  if (!company) {
    return prisma.company.create({
      data: {
        name: 'PT Nexora Nusantara ERP',
        currency: 'IDR',
        fiscalStartMonth: 1,
      },
    });
  }
  return company;
}

export async function updateCompany(data) {
  const existing = await prisma.company.findFirst();
  const payload = {
    name: data.name,
    taxId: data.taxId ?? null,
    email: data.email || null,
    phone: data.phone ?? null,
    address: data.address ?? null,
    currency: data.currency || 'IDR',
    fiscalStartMonth: data.fiscalStartMonth ?? 1,
  };

  if (!existing) {
    return prisma.company.create({ data: payload });
  }
  return prisma.company.update({ where: { id: existing.id }, data: payload });
}

export async function listUsers(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['name', 'email', 'role', 'status', 'createdAt'],
    'createdAt'
  );

  const where = search
    ? {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { department: { contains: search } },
        ],
      }
    : {};

  if (query.role) where.role = query.role;
  if (query.status) where.status = query.status;

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: userSelect,
    }),
    prisma.user.count({ where }),
  ]);

  return { items, meta: { page, limit, total } };
}

export async function createUser(data) {
  const passwordHash = await bcrypt.hash(data.password, 10);
  const permissions =
    Array.isArray(data.permissions) && data.permissions.length > 0
      ? data.permissions
      : ROLE_DEFAULT_PERMISSIONS[data.role] || [];

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash,
      role: data.role,
      department: data.department ?? null,
      permissions,
      status: data.status || 'ACTIVE',
      avatar: data.avatar ?? null,
    },
    select: userSelect,
  });
}

export async function updateUser(id, data) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw notFound('User not found', 'notFound');

  const updateData = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email.toLowerCase();
  if (data.password) updateData.passwordHash = await bcrypt.hash(data.password, 10);
  if (data.role !== undefined) updateData.role = data.role;
  if (data.department !== undefined) updateData.department = data.department;
  if (data.permissions !== undefined) updateData.permissions = data.permissions;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.avatar !== undefined) updateData.avatar = data.avatar;

  return prisma.user.update({
    where: { id },
    data: updateData,
    select: userSelect,
  });
}

export async function deleteUser(id) {
  await prisma.user.delete({ where: { id } });
  return { deleted: true, id };
}
