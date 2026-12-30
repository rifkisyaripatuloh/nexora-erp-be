import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as dashboardService from './dashboard.service.js';

export const summary = asyncHandler(async (req, res) => {
  const period = req.query.period === 'quarterly' ? 'quarterly' : 'monthly';
  const data = await dashboardService.getSummary(period);
  return sendSuccess(res, data);
});
