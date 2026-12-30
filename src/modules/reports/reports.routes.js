import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import * as ctrl from './reports.controller.js';

const router = Router();
router.use(authenticate);
router.use(requirePermission(PERMISSIONS.REPORTS_READ));

router.get('/sales', ctrl.sales);
router.get('/inventory-valuation', ctrl.inventoryValuation);
router.get('/profit-loss', ctrl.profitLoss);
router.get('/balance-sheet', ctrl.balanceSheet);
router.get('/trial-balance', ctrl.trialBalance);
router.get('/hr-payroll', ctrl.hrPayroll);

export default router;
