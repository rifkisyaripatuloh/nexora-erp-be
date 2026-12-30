import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as settingsController from './settings.controller.js';
import { companySchema, createUserSchema, updateUserSchema } from './settings.schema.js';

const router = Router();

router.use(authenticate);

router.get('/company', requirePermission(PERMISSIONS.SETTINGS_READ), settingsController.getCompany);
router.put(
  '/company',
  requirePermission(PERMISSIONS.SETTINGS_WRITE),
  validate({ body: companySchema }),
  settingsController.updateCompany
);

router.get('/users', requirePermission(PERMISSIONS.SETTINGS_READ), settingsController.listUsers);
router.post(
  '/users',
  requirePermission(PERMISSIONS.SETTINGS_WRITE),
  validate({ body: createUserSchema }),
  settingsController.createUser
);
router.put(
  '/users/:id',
  requirePermission(PERMISSIONS.SETTINGS_WRITE),
  validate({ body: updateUserSchema }),
  settingsController.updateUser
);
router.delete(
  '/users/:id',
  requirePermission(PERMISSIONS.SETTINGS_WRITE),
  settingsController.deleteUser
);

export default router;
