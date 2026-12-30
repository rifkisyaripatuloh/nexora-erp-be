import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './purchasing.controller.js';
import {
  createBillPaymentSchema,
  createBillSchema,
  createPoSchema,
  createReceiptSchema,
  updatePoSchema,
  updatePoStatusSchema,
} from './purchasing.schema.js';

const router = Router();
router.use(authenticate);

router.get('/orders', requirePermission(PERMISSIONS.PURCHASING_READ), ctrl.listOrders);
router.get('/orders/:id', requirePermission(PERMISSIONS.PURCHASING_READ), ctrl.getOrderById);
router.post('/orders', requirePermission(PERMISSIONS.PURCHASING_WRITE), validate({ body: createPoSchema }), ctrl.createOrder);
router.put('/orders/:id', requirePermission(PERMISSIONS.PURCHASING_WRITE), validate({ body: updatePoSchema }), ctrl.updateOrder);
router.patch(
  '/orders/:id/status',
  requirePermission(PERMISSIONS.PURCHASING_APPROVE),
  validate({ body: updatePoStatusSchema }),
  ctrl.updateOrderStatus
);

router.get('/receipts', requirePermission(PERMISSIONS.PURCHASING_READ), ctrl.listReceipts);
router.post(
  '/receipts',
  requirePermission(PERMISSIONS.PURCHASING_WRITE),
  validate({ body: createReceiptSchema }),
  ctrl.createReceipt
);

router.get('/bills', requirePermission(PERMISSIONS.PURCHASING_READ), ctrl.listBills);
router.post('/bills', requirePermission(PERMISSIONS.PURCHASING_WRITE), validate({ body: createBillSchema }), ctrl.createBill);
router.post(
  '/bills/:id/payments',
  requirePermission(PERMISSIONS.PURCHASING_WRITE),
  validate({ body: createBillPaymentSchema }),
  ctrl.addBillPayment
);

export default router;
