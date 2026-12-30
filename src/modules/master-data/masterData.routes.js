import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './masterData.controller.js';
import {
  categorySchema,
  customerSchema,
  productSchema,
  supplierSchema,
  unitSchema,
  warehouseSchema,
} from './masterData.schema.js';

const router = Router();

function mountCrud(path, handler, schema, withGetById = false) {
  router.get(path, authenticate, requirePermission(PERMISSIONS.MASTER_READ), handler.list);
  if (withGetById) {
    router.get(`${path}/:id`, authenticate, requirePermission(PERMISSIONS.MASTER_READ), handler.getById);
  }
  router.post(
    path,
    authenticate,
    requirePermission(PERMISSIONS.MASTER_WRITE),
    validate({ body: schema }),
    handler.create
  );
  router.put(
    `${path}/:id`,
    authenticate,
    requirePermission(PERMISSIONS.MASTER_WRITE),
    validate({ body: schema.partial() }),
    handler.update
  );
  router.delete(
    `${path}/:id`,
    authenticate,
    requirePermission(PERMISSIONS.MASTER_DELETE),
    handler.remove
  );
}

mountCrud('/products', ctrl.products, productSchema, true);
mountCrud('/categories', ctrl.categories, categorySchema);
mountCrud('/units', ctrl.units, unitSchema);
mountCrud('/customers', ctrl.customers, customerSchema, true);
mountCrud('/suppliers', ctrl.suppliers, supplierSchema, true);
mountCrud('/warehouses', ctrl.warehouses, warehouseSchema, true);

export default router;
