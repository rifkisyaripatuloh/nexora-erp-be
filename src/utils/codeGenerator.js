import crypto from 'node:crypto';

/**
 * Generates document numbers like SO-202612-0001, PO-202612-0001, INV-202612-0001, etc.
 * Uses prisma count for sequential readability with optional fallback suffix on collision.
 */
export async function generateDocumentNumber(tx, modelName, fieldName, prefix) {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const fullPrefix = `${prefix}-${ym}-`;

  const existing = await tx[modelName].findFirst({
    where: { [fieldName]: { startsWith: fullPrefix } },
    orderBy: { [fieldName]: 'desc' },
    select: { [fieldName]: true },
  });

  let nextSeq = 1;
  if (existing && existing[fieldName]) {
    const tail = String(existing[fieldName]).slice(fullPrefix.length);
    const parsed = Number.parseInt(tail, 10);
    if (!Number.isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }

  return `${fullPrefix}${String(nextSeq).padStart(4, '0')}`;
}

export function generateReference(prefix = 'REF') {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${ym}-${rand}`;
}
