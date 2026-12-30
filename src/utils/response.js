import { resolveLocale, t } from './i18n.js';

export function sendSuccess(res, data = {}, message = null, statusCode = 200) {
  const locale = resolveLocale(res.req);
  return res.status(statusCode).json({
    success: true,
    message: message || t(locale, statusCode === 201 ? 'created' : 'ok'),
    data,
  });
}

export function sendPaginated(res, data = [], meta = {}) {
  const page = Number(meta.page || 1);
  const limit = Number(meta.limit || 10);
  const total = Number(meta.total || 0);
  return res.status(200).json({
    success: true,
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / Math.max(1, limit))),
    },
  });
}

export function sendError(res, statusCode = 500, message = 'Error', errors = null) {
  const payload = {
    success: false,
    message,
  };
  if (errors && Object.keys(errors).length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}
