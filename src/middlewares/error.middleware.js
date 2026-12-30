import { Prisma } from '@prisma/client';
import { resolveLocale, t } from '../utils/i18n.js';
import { sendError } from '../utils/response.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  const locale = resolveLocale(req);
  return sendError(res, 404, `${t(locale, 'notFound')}: ${req.method} ${req.originalUrl}`);
}

export function errorHandler(err, req, res, _next) {
  const locale = resolveLocale(req);

  if (err?.isOperational) {
    const msg = err.messageKey ? t(locale, err.messageKey) : err.message;
    return sendError(res, err.statusCode, msg, err.errors);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
      return sendError(res, 409, t(locale, 'conflict'), {
        [target]: [locale === 'id' ? 'Nilai sudah digunakan' : 'Value already exists'],
      });
    }
    if (err.code === 'P2025') {
      return sendError(res, 404, t(locale, 'notFound'));
    }
    if (err.code === 'P2003') {
      return sendError(
        res,
        400,
        locale === 'id'
          ? 'Referensi data terkait tidak valid atau masih digunakan'
          : 'Related record reference is invalid or still in use'
      );
    }
  }

  if (err?.type === 'entity.parse.failed') {
    return sendError(res, 400, locale === 'id' ? 'Format JSON tidak valid' : 'Invalid JSON payload');
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[ERROR]', err);
  }

  return sendError(res, 500, t(locale, 'internalError'));
}
