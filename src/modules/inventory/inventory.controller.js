import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as inventoryService from './inventory.service.js';

export const listStocks = asyncHandler(async (req, res) => {
  const { items, meta } = await inventoryService.listStocks(req.query);
  return sendPaginated(res, items, meta);
});

export const listMovements = asyncHandler(async (req, res) => {
  const { items, meta } = await inventoryService.listMovements(req.query);
  return sendPaginated(res, items, meta);
});

export const createAdjustment = asyncHandler(async (req, res) => {
  const data = await inventoryService.createAdjustment(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});

export const transferStock = asyncHandler(async (req, res) => {
  const data = await inventoryService.transferStock(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});
