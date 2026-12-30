import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import * as dashboardController from './dashboard.controller.js';

const router = Router();

router.use(authenticate);
router.get('/summary', requirePermission(PERMISSIONS.DASHBOARD_READ), dashboardController.summary);

export default router;
