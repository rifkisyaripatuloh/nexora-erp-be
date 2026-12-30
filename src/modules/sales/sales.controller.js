import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as salesService from './sales.service.js';

export const listOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await salesService.listOrders(req.query);
  return sendPaginated(res, items, meta);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const data = await salesService.getOrderById(req.params.id);
  return sendSuccess(res, data);
});

export const createOrder = asyncHandler(async (req, res) => {
  const data = await salesService.createOrder(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});

export const updateOrder = asyncHandler(async (req, res) => {
  const data = await salesService.updateOrder(req.params.id, req.body);
  return sendSuccess(res, data);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const data = await salesService.updateOrderStatus(req.params.id, req.body.status);
  return sendSuccess(res, data);
});

export const listInvoices = asyncHandler(async (req, res) => {
  const { items, meta } = await salesService.listInvoices(req.query);
  return sendPaginated(res, items, meta);
});

export const getInvoiceById = asyncHandler(async (req, res) => {
  const data = await salesService.getInvoiceById(req.params.id);
  return sendSuccess(res, data);
});

export const createInvoice = asyncHandler(async (req, res) => {
  const data = await salesService.createInvoice(req.body);
  return sendSuccess(res, data, null, 201);
});

export const addPayment = asyncHandler(async (req, res) => {
  const data = await salesService.addPayment(req.params.id, req.body);
  return sendSuccess(res, data, null, 201);
});
