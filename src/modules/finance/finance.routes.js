import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './finance.controller.js';
import { accountSchema, createJournalSchema } from './finance.schema.js';

const router = Router();
router.use(authenticate);

router.get('/accounts', requirePermission(PERMISSIONS.FINANCE_READ), ctrl.listAccounts);
router.post('/accounts', requirePermission(PERMISSIONS.FINANCE_WRITE), validate({ body: accountSchema }), ctrl.createAccount);
router.put('/accounts/:id', requirePermission(PERMISSIONS.FINANCE_WRITE), validate({ body: accountSchema.partial() }), ctrl.updateAccount);
router.delete('/accounts/:id', requirePermission(PERMISSIONS.FINANCE_WRITE), ctrl.deleteAccount);

router.get('/journals', requirePermission(PERMISSIONS.FINANCE_READ), ctrl.listJournals);
router.get('/journals/:id', requirePermission(PERMISSIONS.FINANCE_READ), ctrl.getJournalById);
router.post('/journals', requirePermission(PERMISSIONS.FINANCE_WRITE), validate({ body: createJournalSchema }), ctrl.createJournal);
router.patch('/journals/:id/post', requirePermission(PERMISSIONS.FINANCE_POST), ctrl.postJournal);

router.get('/ledger', requirePermission(PERMISSIONS.FINANCE_READ), ctrl.getLedger);
router.get('/receivables-payables', requirePermission(PERMISSIONS.FINANCE_READ), ctrl.getReceivablesPayables);

export default router;
