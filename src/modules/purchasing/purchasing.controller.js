import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as purchasingService from './purchasing.service.js';

export const listOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await purchasingService.listOrders(req.query);
  return sendPaginated(res, items, meta);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const data = await purchasingService.getOrderById(req.params.id);
  return sendSuccess(res, data);
});

export const createOrder = asyncHandler(async (req, res) => {
  const data = await purchasingService.createOrder(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});

export const updateOrder = asyncHandler(async (req, res) => {
  const data = await purchasingService.updateOrder(req.params.id, req.body);
  return sendSuccess(res, data);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const data = await purchasingService.updateOrderStatus(req.params.id, req.body.status);
  return sendSuccess(res, data);
});

export const listReceipts = asyncHandler(async (req, res) => {
  const { items, meta } = await purchasingService.listReceipts(req.query);
  return sendPaginated(res, items, meta);
});

export const createReceipt = asyncHandler(async (req, res) => {
  const data = await purchasingService.createReceipt(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});

export const listBills = asyncHandler(async (req, res) => {
  const { items, meta } = await purchasingService.listBills(req.query);
  return sendPaginated(res, items, meta);
});

export const createBill = asyncHandler(async (req, res) => {
  const data = await purchasingService.createBill(req.body);
  return sendSuccess(res, data, null, 201);
});

export const addBillPayment = asyncHandler(async (req, res) => {
  const data = await purchasingService.addBillPayment(req.params.id, req.body);
  return sendSuccess(res, data, null, 201);
});
