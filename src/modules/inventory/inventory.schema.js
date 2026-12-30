import { z } from 'zod';

export const adjustmentSchema = z.object({
  warehouseId: z.string().min(1),
  productId: z.string().min(1),
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
  quantity: z.coerce.number().int().positive('Jumlah harus lebih dari 0'),
  reason: z.string().max(255).optional().nullable(),
  reference: z.string().max(100).optional().nullable(),
});

export const transferSchema = z.object({
  fromWarehouseId: z.string().min(1),
  toWarehouseId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive('Jumlah harus lebih dari 0'),
  notes: z.string().max(255).optional().nullable(),
});
