import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as masterService from './masterData.service.js';

function makeHandlers(service) {
  return {
    list: asyncHandler(async (req, res) => {
      const { items, meta } = await service.list(req.query);
      return sendPaginated(res, items, meta);
    }),
    getById: asyncHandler(async (req, res) => {
      const data = await service.getById(req.params.id);
      return sendSuccess(res, data);
    }),
    create: asyncHandler(async (req, res) => {
      const data = await service.create(req.body);
      return sendSuccess(res, data, null, 201);
    }),
    update: asyncHandler(async (req, res) => {
      const data = await service.update(req.params.id, req.body);
      return sendSuccess(res, data);
    }),
    remove: asyncHandler(async (req, res) => {
      const data = await service.remove(req.params.id);
      return sendSuccess(res, data);
    }),
  };
}

export const products = makeHandlers(masterService.products);
export const categories = makeHandlers(masterService.categories);
export const units = makeHandlers(masterService.units);
export const customers = makeHandlers(masterService.customers);
export const suppliers = makeHandlers(masterService.suppliers);
export const warehouses = makeHandlers(masterService.warehouses);
