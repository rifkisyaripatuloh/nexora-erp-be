import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as settingsService from './settings.service.js';

export const getCompany = asyncHandler(async (_req, res) => {
  const data = await settingsService.getCompany();
  return sendSuccess(res, data);
});

export const updateCompany = asyncHandler(async (req, res) => {
  const data = await settingsService.updateCompany(req.body);
  return sendSuccess(res, data);
});

export const listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await settingsService.listUsers(req.query);
  return sendPaginated(res, items, meta);
});

export const createUser = asyncHandler(async (req, res) => {
  const data = await settingsService.createUser(req.body);
  return sendSuccess(res, data, null, 201);
});

export const updateUser = asyncHandler(async (req, res) => {
  const data = await settingsService.updateUser(req.params.id, req.body);
  return sendSuccess(res, data);
});

export const deleteUser = asyncHandler(async (req, res) => {
  const data = await settingsService.deleteUser(req.params.id);
  return sendSuccess(res, data);
});
