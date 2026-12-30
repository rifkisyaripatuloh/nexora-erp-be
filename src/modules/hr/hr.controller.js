import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as hrService from './hr.service.js';

export const listDepartments = asyncHandler(async (req, res) => {
  const { items, meta } = await hrService.listDepartments(req.query);
  return sendPaginated(res, items, meta);
});
export const createDepartment = asyncHandler(async (req, res) => sendSuccess(res, await hrService.createDepartment(req.body), null, 201));
export const updateDepartment = asyncHandler(async (req, res) => sendSuccess(res, await hrService.updateDepartment(req.params.id, req.body)));
export const deleteDepartment = asyncHandler(async (req, res) => sendSuccess(res, await hrService.deleteDepartment(req.params.id)));

export const listEmployees = asyncHandler(async (req, res) => {
  const { items, meta } = await hrService.listEmployees(req.query);
  return sendPaginated(res, items, meta);
});
export const getEmployeeById = asyncHandler(async (req, res) => sendSuccess(res, await hrService.getEmployeeById(req.params.id)));
export const createEmployee = asyncHandler(async (req, res) => sendSuccess(res, await hrService.createEmployee(req.body), null, 201));
export const updateEmployee = asyncHandler(async (req, res) => sendSuccess(res, await hrService.updateEmployee(req.params.id, req.body)));
export const deleteEmployee = asyncHandler(async (req, res) => sendSuccess(res, await hrService.deleteEmployee(req.params.id)));

export const listAttendance = asyncHandler(async (req, res) => {
  const { items, meta } = await hrService.listAttendance(req.query);
  return sendPaginated(res, items, meta);
});
export const recordAttendance = asyncHandler(async (req, res) => sendSuccess(res, await hrService.recordAttendance(req.body), null, 201));

export const listLeaves = asyncHandler(async (req, res) => {
  const { items, meta } = await hrService.listLeaves(req.query);
  return sendPaginated(res, items, meta);
});
export const createLeave = asyncHandler(async (req, res) => sendSuccess(res, await hrService.createLeave(req.body), null, 201));
export const decideLeave = asyncHandler(async (req, res) => sendSuccess(res, await hrService.decideLeave(req.params.id, req.user.id, req.body)));

export const listPayroll = asyncHandler(async (req, res) => {
  const { items, meta } = await hrService.listPayroll(req.query);
  return sendPaginated(res, items, meta);
});
export const generatePayroll = asyncHandler(async (req, res) => sendSuccess(res, await hrService.generatePayroll(req.body), null, 201));
export const payPayroll = asyncHandler(async (req, res) => sendSuccess(res, await hrService.payPayroll(req.params.id)));
