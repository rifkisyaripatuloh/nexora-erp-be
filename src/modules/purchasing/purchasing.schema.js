import { z } from 'zod';

const poItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().min(0),
});

export const createPoSchema = z.object({
  supplierId: z.string().min(1),
  warehouseId: z.string().min(1),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(poItemSchema).min(1, 'Minimal 1 item wajib diisi'),
});

export const updatePoSchema = z.object({
  supplierId: z.string().min(1).optional(),
  warehouseId: z.string().min(1).optional(),
  expectedDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(poItemSchema).min(1).optional(),
});

export const updatePoStatusSchema = z.object({
  status: z.enum(['DRAFT', 'APPROVED', 'RECEIVED', 'CANCELLED']),
});

export const createReceiptSchema = z.object({
  purchaseOrderId: z.string().min(1),
  receivedDate: z.string().min(1),
});

export const createBillSchema = z.object({
  purchaseOrderId: z.string().optional().nullable(),
  supplierId: z.string().min(1),
  dueDate: z.string().min(1),
  totalAmount: z.coerce.number().positive(),
});

export const createBillPaymentSchema = z.object({
  amount: z.coerce.number().positive('Nominal pembayaran harus lebih dari 0'),
  paymentDate: z.string().min(1),
  paymentMethod: z.enum(['BANK_TRANSFER', 'CASH', 'GIRO']),
  reference: z.string().max(100).optional().nullable(),
});
