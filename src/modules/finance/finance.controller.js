import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendPaginated, sendSuccess } from '../../utils/response.js';
import * as financeService from './finance.service.js';

export const listAccounts = asyncHandler(async (req, res) => {
  const { items, meta } = await financeService.listAccounts(req.query);
  return sendPaginated(res, items, meta);
});

export const createAccount = asyncHandler(async (req, res) => {
  const data = await financeService.createAccount(req.body);
  return sendSuccess(res, data, null, 201);
});

export const updateAccount = asyncHandler(async (req, res) => {
  const data = await financeService.updateAccount(req.params.id, req.body);
  return sendSuccess(res, data);
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const data = await financeService.deleteAccount(req.params.id);
  return sendSuccess(res, data);
});

export const listJournals = asyncHandler(async (req, res) => {
  const { items, meta } = await financeService.listJournals(req.query);
  return sendPaginated(res, items, meta);
});

export const getJournalById = asyncHandler(async (req, res) => {
  const data = await financeService.getJournalById(req.params.id);
  return sendSuccess(res, data);
});

export const createJournal = asyncHandler(async (req, res) => {
  const data = await financeService.createJournal(req.user.id, req.body);
  return sendSuccess(res, data, null, 201);
});

export const postJournal = asyncHandler(async (req, res) => {
  const data = await financeService.postJournal(req.params.id);
  return sendSuccess(res, data);
});

export const getLedger = asyncHandler(async (req, res) => {
  const data = await financeService.getLedger(req.query);
  return sendSuccess(res, data);
});

export const getReceivablesPayables = asyncHandler(async (_req, res) => {
  const data = await financeService.getReceivablesPayables();
  return sendSuccess(res, data);
});
