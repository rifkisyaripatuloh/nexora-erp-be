import { resolveLocale, t } from '../utils/i18n.js';
import { sendError } from '../utils/response.js';

function formatZodErrors(zodError) {
  const formatted = {};
  for (const issue of zodError.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'root';
    if (!formatted[key]) {
      formatted[key] = [];
    }
    formatted[key].push(issue.message);
  }
  return formatted;
}

export function validate({ body, query, params } = {}) {
  return (req, res, next) => {
    const locale = resolveLocale(req);
    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        return sendError(res, 400, t(locale, 'validationFailed'), formatZodErrors(result.error));
      }
      req.params = result.data;
    }
    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        return sendError(res, 400, t(locale, 'validationFailed'), formatZodErrors(result.error));
      }
      req.query = result.data;
    }
    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        return sendError(res, 400, t(locale, 'validationFailed'), formatZodErrors(result.error));
      }
      req.body = result.data;
    }
    next();
  };
}
