import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { prisma } from './config/database.js';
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

router.get('/health', async (req, res) => {
  const data = { status: 'healthy', timestamp: new Date().toISOString() };
  if (req.query.db === '1') {
    try {
      await prisma.$queryRaw`SELECT 1`;
      data.db = 'connected';
    } catch (err) {
      data.db = 'error';
      const safeMsg = String(err?.message || '')
        .replace(/mysql:\/\/\S+/gi, 'mysql://[REDACTED]')
        .replace(/(password|secret|token)=\S+/gi, '$1=[REDACTED]')
        .slice(0, 600);
      let prismaClientFiles = null;
      try {
        prismaClientFiles = fs.readdirSync(path.join(process.cwd(), 'node_modules', '.prisma', 'client'));
      } catch (fsErr) {
        prismaClientFiles = `missing: ${fsErr?.code || 'ERR'}`;
      }
      data.dbError = {
        name: err?.name || 'Error',
        code: err?.errorCode || err?.code || null,
        message: safeMsg,
        prismaClientFiles,
      };
    }
  }
  res.json({
    success: true,
    message: 'OK',
    data,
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
