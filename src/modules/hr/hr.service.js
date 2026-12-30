import { prisma } from '../../config/database.js';
import { notFound } from '../../utils/errors.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

function mapEmployee(e) {
  return {
    id: e.id,
    employeeCode: e.employeeCode,
    fullName: e.fullName,
    email: e.email,
    phone: e.phone,
    departmentId: e.departmentId,
    departmentName: e.department?.name || null,
    position: e.position,
    joinDate: e.joinDate,
    baseSalary: toNumber(e.baseSalary),
    status: e.status,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

function mapPayroll(p) {
  return {
    id: p.id,
    employeeId: p.employeeId,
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
    createdAt: p.createdAt,
  };
}

export async function listDepartments(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['code', 'name', 'createdAt'],
    'createdAt'
  );
  const where = search
    ? { OR: [{ code: { contains: search } }, { name: { contains: search } }] }
    : {};

  const [rows, total] = await Promise.all([
    prisma.department.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: { _count: { select: { employees: true } } },
    }),
    prisma.department.count({ where }),
  ]);

  const items = rows.map((d) => ({
    id: d.id,
    code: d.code,
    name: d.name,
    description: d.description,
    headcount: d._count?.employees ?? 0,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  }));

  return { items, meta: { page, limit, total } };
}

export async function createDepartment(data) {
  return prisma.department.create({ data });
}

export async function updateDepartment(id, data) {
  return prisma.department.update({ where: { id }, data });
}

export async function deleteDepartment(id) {
  await prisma.department.delete({ where: { id } });
  return { deleted: true, id };
}

export async function listEmployees(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['employeeCode', 'fullName', 'joinDate', 'status', 'createdAt'],
    'createdAt'
  );
  const where = {};
  if (search) {
    where.OR = [
      { employeeCode: { contains: search } },
      { fullName: { contains: search } },
      { email: { contains: search } },
      { position: { contains: search } },
    ];
  }
  if (query.departmentId) where.departmentId = query.departmentId;
  if (query.status && ['ACTIVE', 'INACTIVE'].includes(query.status)) where.status = query.status;

  const [rows, total] = await Promise.all([
    prisma.employee.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: { department: { select: { name: true } } },
    }),
    prisma.employee.count({ where }),
  ]);

  return { items: rows.map(mapEmployee), meta: { page, limit, total } };
}

export async function getEmployeeById(id) {
  const row = await prisma.employee.findUnique({
    where: { id },
    include: { department: { select: { name: true } } },
  });
  if (!row) throw notFound('Employee not found', 'notFound');
  return mapEmployee(row);
}

export async function createEmployee(data) {
  const row = await prisma.employee.create({
    data: {
      employeeCode: data.employeeCode,
      fullName: data.fullName,
      email: data.email || null,
      phone: data.phone ?? null,
      departmentId: data.departmentId || null,
      position: data.position ?? null,
      joinDate: new Date(data.joinDate),
      baseSalary: roundMoney(data.baseSalary),
      status: data.status || 'ACTIVE',
    },
    include: { department: { select: { name: true } } },
  });
  return mapEmployee(row);
}

export async function updateEmployee(id, data) {
  const updateData = { ...data };
  if (updateData.email === '') updateData.email = null;
  if (updateData.joinDate) updateData.joinDate = new Date(updateData.joinDate);
  if (updateData.baseSalary !== undefined) updateData.baseSalary = roundMoney(updateData.baseSalary);

  const row = await prisma.employee.update({
    where: { id },
    data: updateData,
    include: { department: { select: { name: true } } },
  });
  return mapEmployee(row);
}

export async function deleteEmployee(id) {
  await prisma.employee.delete({ where: { id } });
  return { deleted: true, id };
}

export async function listAttendance(query) {
  const { page, limit, skip } = parsePagination(query, ['date', 'createdAt'], 'date');
  const where = {};
  if (query.employeeId) where.employeeId = query.employeeId;
  if (query.status) where.status = query.status;
  if (query.dateFrom || query.dateTo) {
    where.date = {};
    if (query.dateFrom) where.date.gte = new Date(query.dateFrom);
    if (query.dateTo) where.date.lte = new Date(query.dateTo);
  }

  const [rows, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: { employee: { select: { employeeCode: true, fullName: true } } },
    }),
    prisma.attendance.count({ where }),
  ]);

  const items = rows.map((a) => ({
    ...a,
    employeeCode: a.employee?.employeeCode || null,
    employeeName: a.employee?.fullName || null,
  }));

  return { items, meta: { page, limit, total } };
}

export async function recordAttendance(data) {
  const dateObj = new Date(data.date);
  return prisma.attendance.upsert({
    where: { employeeId_date: { employeeId: data.employeeId, date: dateObj } },
    update: {
      checkIn: data.checkIn ?? null,
      checkOut: data.checkOut ?? null,
      status: data.status,
      notes: data.notes ?? null,
    },
    create: {
      employeeId: data.employeeId,
      date: dateObj,
      checkIn: data.checkIn ?? null,
      checkOut: data.checkOut ?? null,
      status: data.status,
      notes: data.notes ?? null,
    },
  });
}

export async function listLeaves(query) {
  const { page, limit, skip } = parsePagination(query, ['startDate', 'createdAt'], 'createdAt');
  const where = {};
  if (query.employeeId) where.employeeId = query.employeeId;
  if (query.status) where.status = query.status;

  const [rows, total] = await Promise.all([
    prisma.leaveRequest.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: { select: { employeeCode: true, fullName: true } },
        decider: { select: { name: true } },
      },
    }),
    prisma.leaveRequest.count({ where }),
  ]);

  const items = rows.map((l) => ({
    ...l,
    employeeCode: l.employee?.employeeCode || null,
    employeeName: l.employee?.fullName || null,
    decidedByName: l.decider?.name || null,
  }));

  return { items, meta: { page, limit, total } };
}

export async function createLeave(data) {
  return prisma.leaveRequest.create({
    data: {
      employeeId: data.employeeId,
      leaveType: data.leaveType,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      reason: data.reason ?? null,
      status: 'PENDING',
    },
  });
}

export async function decideLeave(id, userId, { status, note }) {
  return prisma.leaveRequest.update({
    where: { id },
    data: {
      status,
      decisionNote: note ?? null,
      decidedBy: userId,
    },
  });
}

export async function listPayroll(query) {
  const { page, limit, skip } = parsePagination(query, ['createdAt', 'year', 'month'], 'createdAt');
  const where = {};
  if (query.employeeId) where.employeeId = query.employeeId;
  if (query.month) where.month = Number(query.month);
  if (query.year) where.year = Number(query.year);
  if (query.status) where.status = query.status;

  const [rows, total] = await Promise.all([
    prisma.payroll.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: {
        employee: {
          select: {
            employeeCode: true,
            fullName: true,
            department: { select: { name: true } },
          },
        },
      },
    }),
    prisma.payroll.count({ where }),
  ]);

  return { items: rows.map(mapPayroll), meta: { page, limit, total } };
}

export async function generatePayroll(data) {
  const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
  if (!employee) throw notFound('Employee not found', 'notFound');

  // Server-side calculation of netSalary
  const baseSalary = toNumber(employee.baseSalary);
  const allowances = roundMoney(data.allowances);
  const deductions = roundMoney(data.deductions);
  const netSalary = roundMoney(Math.max(0, baseSalary + allowances - deductions));

  const row = await prisma.payroll.upsert({
    where: {
      employeeId_month_year: {
        employeeId: data.employeeId,
        month: data.month,
        year: data.year,
      },
    },
    update: { baseSalary, allowances, deductions, netSalary },
    create: {
      employeeId: data.employeeId,
      month: data.month,
      year: data.year,
      baseSalary,
      allowances,
      deductions,
      netSalary,
      status: 'PENDING',
    },
    include: {
      employee: {
        select: {
          employeeCode: true,
          fullName: true,
          department: { select: { name: true } },
        },
      },
    },
  });

  return mapPayroll(row);
}

export async function payPayroll(id) {
  const row = await prisma.payroll.update({
    where: { id },
    data: { status: 'PAID', paidAt: new Date() },
    include: {
      employee: {
        select: {
          employeeCode: true,
          fullName: true,
          department: { select: { name: true } },
        },
      },
    },
  });
  return mapPayroll(row);
}
