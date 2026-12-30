import { z } from 'zod';

const orderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().min(0),
});

export const createOrderSchema = z.object({
  customerId: z.string().min(1),
  orderDate: z.string().min(1),
  dueDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(orderItemSchema).min(1, 'Minimal 1 item wajib diisi'),
});

export const updateOrderSchema = z.object({
  customerId: z.string().min(1).optional(),
  orderDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(orderItemSchema).min(1).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['DRAFT', 'CONFIRMED', 'SHIPPED', 'INVOICED', 'CANCELLED']),
});

export const createInvoiceSchema = z.object({
  salesOrderId: z.string().optional().nullable(),
  customerId: z.string().min(1),
  issueDate: z.string().min(1),
  dueDate: z.string().min(1),
  totalAmount: z.coerce.number().positive(),
});

export const createPaymentSchema = z.object({
  amount: z.coerce.number().positive('Nominal pembayaran harus lebih dari 0'),
  paymentDate: z.string().min(1),
  paymentMethod: z.enum(['BANK_TRANSFER', 'CASH', 'CARD', 'GIRO']),
  reference: z.string().max(100).optional().nullable(),
});
