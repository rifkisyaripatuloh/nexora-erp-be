import { Router } from 'express';
import authRoutes from './modules/auth/auth.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import financeRoutes from './modules/finance/finance.routes.js';
import hrRoutes from './modules/hr/hr.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import masterDataRoutes from './modules/master-data/masterData.routes.js';
import purchasingRoutes from './modules/purchasing/purchasing.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import salesRoutes from './modules/sales/sales.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'OK',
    data: { status: 'healthy', timestamp: new Date().toISOString() },
  });
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/', masterDataRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/sales', salesRoutes);
router.use('/purchasing', purchasingRoutes);
router.use('/finance', financeRoutes);
router.use('/hr', hrRoutes);
router.use('/reports', reportsRoutes);
router.use('/settings', settingsRoutes);

export default router;
