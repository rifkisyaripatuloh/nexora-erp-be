import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import * as reportsService from './reports.service.js';

export const sales = asyncHandler(async (req, res) => sendSuccess(res, await reportsService.getSalesReport(req.query)));
export const inventoryValuation = asyncHandler(async (req, res) => sendSuccess(res, await reportsService.getInventoryValuation(req.query)));
export const profitLoss = asyncHandler(async (req, res) => sendSuccess(res, await reportsService.getProfitLoss(req.query)));
export const balanceSheet = asyncHandler(async (_req, res) => sendSuccess(res, await reportsService.getBalanceSheet()));
export const trialBalance = asyncHandler(async (req, res) => sendSuccess(res, await reportsService.getTrialBalance(req.query)));
export const hrPayroll = asyncHandler(async (req, res) => sendSuccess(res, await reportsService.getHrPayrollReport(req.query)));
