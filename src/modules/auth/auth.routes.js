import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as authController from './auth.controller.js';
import {
  changePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
} from './auth.schema.js';

const router = Router();

router.post('/login', validate({ body: loginSchema }), authController.login);
router.post('/refresh', validate({ body: refreshSchema }), authController.refresh);
router.post('/logout', authenticate, validate({ body: logoutSchema }), authController.logout);
router.get('/me', authenticate, authController.me);
router.put(
  '/password',
  authenticate,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;
