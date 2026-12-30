import { z } from 'zod';

const statusEnum = z.enum(['ACTIVE', 'INACTIVE']);

export const categorySchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(150),
  description: z.string().optional().nullable(),
});

export const unitSchema = z.object({
  code: z.string().min(1).max(30),
  name: z.string().min(1).max(100),
  description: z.string().optional().nullable(),
});

export const productSchema = z.object({
  sku: z.string().min(1).max(80),
  name: z.string().min(1).max(200),
  categoryId: z.string().min(1),
  unitId: z.string().min(1),
  costPrice: z.coerce.number().min(0).default(0),
  sellingPrice: z.coerce.number().min(0).default(0),
  reorderLevel: z.coerce.number().int().min(0).default(0),
  status: statusEnum.default('ACTIVE'),
});

export const customerSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  contactPerson: z.string().max(150).optional().nullable(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  phone: z.string().max(50).optional().nullable(),
  taxId: z.string().max(60).optional().nullable(),
  creditLimit: z.coerce.number().min(0).default(0),
  paymentTerms: z.coerce.number().int().min(0).default(30),
  address: z.string().optional().nullable(),
  status: statusEnum.default('ACTIVE'),
});

export const supplierSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  contactPerson: z.string().max(150).optional().nullable(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  phone: z.string().max(50).optional().nullable(),
  taxId: z.string().max(60).optional().nullable(),
  paymentTerms: z.coerce.number().int().min(0).default(30),
  address: z.string().optional().nullable(),
  status: statusEnum.default('ACTIVE'),
});

export const warehouseSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(150),
  location: z.string().max(200).optional().nullable(),
  manager: z.string().max(150).optional().nullable(),
  capacity: z.coerce.number().int().min(0).default(0),
  address: z.string().optional().nullable(),
  status: statusEnum.default('ACTIVE'),
});
