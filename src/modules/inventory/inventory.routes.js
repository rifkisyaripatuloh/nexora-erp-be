import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './inventory.controller.js';
import { adjustmentSchema, transferSchema } from './inventory.schema.js';

const router = Router();
router.use(authenticate);

router.get('/stocks', requirePermission(PERMISSIONS.INVENTORY_READ), ctrl.listStocks);
router.get('/movements', requirePermission(PERMISSIONS.INVENTORY_READ), ctrl.listMovements);
router.post(
  '/adjustments',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate({ body: adjustmentSchema }),
  ctrl.createAdjustment
);
router.post(
  '/transfers',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  validate({ body: transferSchema }),
  ctrl.transferStock
);

export default router;
