import { z } from 'zod';

export const departmentSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(150),
  description: z.string().optional().nullable(),
});

export const employeeSchema = z.object({
  employeeCode: z.string().min(1).max(50),
  fullName: z.string().min(1).max(150),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  phone: z.string().max(50).optional().nullable(),
  departmentId: z.string().optional().nullable(),
  position: z.string().max(120).optional().nullable(),
  joinDate: z.string().min(1),
  baseSalary: z.coerce.number().min(0).default(0),
  status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

export const attendanceSchema = z.object({
  employeeId: z.string().min(1),
  date: z.string().min(1),
  checkIn: z.string().max(10).optional().nullable(),
  checkOut: z.string().max(10).optional().nullable(),
  status: z.enum(['PRESENT', 'LATE', 'ABSENT', 'LEAVE']).default('PRESENT'),
  notes: z.string().max(255).optional().nullable(),
});

export const leaveSchema = z.object({
  employeeId: z.string().min(1),
  leaveType: z.enum(['ANNUAL', 'SICK', 'UNPAID']),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  reason: z.string().optional().nullable(),
});

export const leaveDecisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().optional().nullable(),
});

export const payrollSchema = z.object({
  employeeId: z.string().min(1),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  allowances: z.coerce.number().min(0).default(0),
  deductions: z.coerce.number().min(0).default(0),
});
