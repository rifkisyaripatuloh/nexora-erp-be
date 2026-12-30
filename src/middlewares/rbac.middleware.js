import { hasPermission } from '../config/permissions.js';
import { forbidden, unauthorized } from '../utils/errors.js';

export function requirePermission(...permissions) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(unauthorized('Authentication required', 'unauthorized'));
    }
    const allowed = permissions.some((perm) => hasPermission(req.user, perm));
    if (!allowed) {
      return next(forbidden('You do not have permission to access this resource', 'forbidden'));
    }
    next();
  };
}
