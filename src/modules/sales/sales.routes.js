import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './sales.controller.js';
import {
  createInvoiceSchema,
  createOrderSchema,
  createPaymentSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
} from './sales.schema.js';

const router = Router();
router.use(authenticate);

router.get('/orders', requirePermission(PERMISSIONS.SALES_READ), ctrl.listOrders);
router.get('/orders/:id', requirePermission(PERMISSIONS.SALES_READ), ctrl.getOrderById);
router.post('/orders', requirePermission(PERMISSIONS.SALES_WRITE), validate({ body: createOrderSchema }), ctrl.createOrder);
router.put('/orders/:id', requirePermission(PERMISSIONS.SALES_WRITE), validate({ body: updateOrderSchema }), ctrl.updateOrder);
router.patch(
  '/orders/:id/status',
  requirePermission(PERMISSIONS.SALES_APPROVE),
  validate({ body: updateOrderStatusSchema }),
  ctrl.updateOrderStatus
);

router.get('/invoices', requirePermission(PERMISSIONS.SALES_READ), ctrl.listInvoices);
router.get('/invoices/:id', requirePermission(PERMISSIONS.SALES_READ), ctrl.getInvoiceById);
router.post('/invoices', requirePermission(PERMISSIONS.SALES_WRITE), validate({ body: createInvoiceSchema }), ctrl.createInvoice);
router.post(
  '/invoices/:id/payments',
  requirePermission(PERMISSIONS.SALES_WRITE),
  validate({ body: createPaymentSchema }),
  ctrl.addPayment
);

export default router;
