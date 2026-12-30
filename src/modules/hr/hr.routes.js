import { Router } from 'express';
import { PERMISSIONS } from '../../config/permissions.js';
import { authenticate } from '../../middlewares/auth.middleware.js';
import { requirePermission } from '../../middlewares/rbac.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import * as ctrl from './hr.controller.js';
import {
  attendanceSchema,
  departmentSchema,
  employeeSchema,
  leaveDecisionSchema,
  leaveSchema,
  payrollSchema,
} from './hr.schema.js';

const router = Router();
router.use(authenticate);

router.get('/departments', requirePermission(PERMISSIONS.HR_READ), ctrl.listDepartments);
router.post('/departments', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: departmentSchema }), ctrl.createDepartment);
router.put('/departments/:id', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: departmentSchema.partial() }), ctrl.updateDepartment);
router.delete('/departments/:id', requirePermission(PERMISSIONS.HR_WRITE), ctrl.deleteDepartment);

router.get('/employees', requirePermission(PERMISSIONS.HR_READ), ctrl.listEmployees);
router.get('/employees/:id', requirePermission(PERMISSIONS.HR_READ), ctrl.getEmployeeById);
router.post('/employees', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: employeeSchema }), ctrl.createEmployee);
router.put('/employees/:id', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: employeeSchema.partial() }), ctrl.updateEmployee);
router.delete('/employees/:id', requirePermission(PERMISSIONS.HR_WRITE), ctrl.deleteEmployee);

router.get('/attendance', requirePermission(PERMISSIONS.HR_READ), ctrl.listAttendance);
router.post('/attendance', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: attendanceSchema }), ctrl.recordAttendance);

router.get('/leaves', requirePermission(PERMISSIONS.HR_READ), ctrl.listLeaves);
router.post('/leaves', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: leaveSchema }), ctrl.createLeave);
router.patch('/leaves/:id/decision', requirePermission(PERMISSIONS.HR_APPROVE), validate({ body: leaveDecisionSchema }), ctrl.decideLeave);

router.get('/payroll', requirePermission(PERMISSIONS.HR_READ), ctrl.listPayroll);
router.post('/payroll', requirePermission(PERMISSIONS.HR_WRITE), validate({ body: payrollSchema }), ctrl.generatePayroll);
router.patch('/payroll/:id/pay', requirePermission(PERMISSIONS.HR_APPROVE), ctrl.payPayroll);

export default router;
