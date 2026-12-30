import { z } from 'zod';

const roleEnum = z.enum(['SUPER_ADMIN', 'MANAGER', 'FINANCE', 'INVENTORY', 'HR', 'STAFF']);
const statusEnum = z.enum(['ACTIVE', 'INACTIVE']);

export const companySchema = z.object({
  name: z.string().min(1, 'Nama perusahaan wajib diisi').max(200),
  taxId: z.string().max(60).optional().nullable(),
  email: z.string().email('Format email tidak valid').optional().or(z.literal('')).nullable(),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().optional().nullable(),
  currency: z.string().min(3).max(10).default('IDR'),
  fiscalStartMonth: z.coerce.number().int().min(1).max(12).default(1),
});

export const createUserSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi').max(150),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Kata sandi minimal 6 karakter'),
  role: roleEnum.default('STAFF'),
  department: z.string().max(100).optional().nullable(),
  permissions: z.array(z.string()).optional(),
  status: statusEnum.default('ACTIVE'),
  avatar: z.string().max(255).optional().nullable(),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: roleEnum.optional(),
  department: z.string().max(100).optional().nullable(),
  permissions: z.array(z.string()).optional(),
  status: statusEnum.optional(),
  avatar: z.string().max(255).optional().nullable(),
});
