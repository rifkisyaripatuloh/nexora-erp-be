import { z } from 'zod';

export const accountSchema = z.object({
  code: z.string().min(1).max(30),
  name: z.string().min(1).max(150),
  type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
  description: z.string().optional().nullable(),
});

const journalLineSchema = z.object({
  accountId: z.string().min(1),
  debit: z.coerce.number().min(0).default(0),
  credit: z.coerce.number().min(0).default(0),
});

export const createJournalSchema = z.object({
  entryDate: z.string().min(1),
  reference: z.string().max(100).optional().nullable(),
  description: z.string().optional().nullable(),
  lines: z.array(journalLineSchema).min(2, 'Jurnal minimal memiliki 2 baris'),
});
