import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as authService from './auth.service.js';

export const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  return sendSuccess(res, data);
});

export const refresh = asyncHandler(async (req, res) => {
  const data = await authService.refresh(req.body);
  return sendSuccess(res, data);
});

export const logout = asyncHandler(async (req, res) => {
  const data = await authService.logout(req.user.id, req.body?.refreshToken);
  return sendSuccess(res, data);
});

export const me = asyncHandler(async (req, res) => {
  const data = await authService.getMe(req.user.id);
  return sendSuccess(res, data);
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user.id, req.body);
  return sendSuccess(res, data);
});
