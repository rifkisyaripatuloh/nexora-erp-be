import { prisma } from '../../config/database.js';
import { generateDocumentNumber } from '../../utils/codeGenerator.js';
import { badRequest, notFound } from '../../utils/errors.js';
import { roundMoney, toNumber } from '../../utils/numbers.js';
import { parsePagination } from '../../utils/pagination.js';

function mapAccount(a) {
  return { ...a, balance: toNumber(a.balance) };
}

function mapJournal(j) {
  return {
    id: j.id,
    journalNumber: j.journalNumber,
    entryDate: j.entryDate,
    reference: j.reference,
    description: j.description,
    totalDebit: toNumber(j.totalDebit),
    totalCredit: toNumber(j.totalCredit),
    status: j.status,
    postedAt: j.postedAt,
    createdBy: j.createdBy,
    lines: (j.lines || []).map((l) => ({
      id: l.id,
      accountId: l.accountId,
      accountCode: l.account?.code || null,
      accountName: l.account?.name || null,
      accountType: l.account?.type || null,
      debit: toNumber(l.debit),
      credit: toNumber(l.credit),
    })),
    createdAt: j.createdAt,
  };
}

export async function listAccounts(query) {
  const { page, limit, skip, search, sortBy, sortOrder } = parsePagination(
    query,
    ['code', 'name', 'type', 'balance', 'createdAt'],
    'code'
  );
  const where = {};
  if (search) {
    where.OR = [{ code: { contains: search } }, { name: { contains: search } }];
  }
  if (query.type) where.type = query.type;

  const [rows, total] = await Promise.all([
    prisma.account.findMany({ where, skip, take: limit, orderBy: { [sortBy]: sortOrder } }),
    prisma.account.count({ where }),
  ]);

  return { items: rows.map(mapAccount), meta: { page, limit, total } };
}

export async function createAccount(data) {
  return mapAccount(await prisma.account.create({ data }));
}

export async function updateAccount(id, data) {
  return mapAccount(await prisma.account.update({ where: { id }, data }));
}

export async function deleteAccount(id) {
  await prisma.account.delete({ where: { id } });
  return { deleted: true, id };
}

export async function listJournals(query) {
  const { page, limit, skip, search } = parsePagination(query, ['entryDate', 'createdAt'], 'entryDate');
  const where = {};
  if (search) {
    where.OR = [
      { journalNumber: { contains: search } },
      { reference: { contains: search } },
      { description: { contains: search } },
    ];
  }
  if (query.status && ['DRAFT', 'POSTED'].includes(query.status)) where.status = query.status;

  const [rows, total] = await Promise.all([
    prisma.journalEntry.findMany({
      where,
      skip,
      take: limit,
      orderBy: { entryDate: 'desc' },
      include: {
        lines: { include: { account: { select: { code: true, name: true, type: true } } } },
      },
    }),
    prisma.journalEntry.count({ where }),
  ]);

  return { items: rows.map(mapJournal), meta: { page, limit, total } };
}

export async function getJournalById(id) {
  const row = await prisma.journalEntry.findUnique({
    where: { id },
    include: {
      lines: { include: { account: { select: { code: true, name: true, type: true } } } },
    },
  });
  if (!row) throw notFound('Journal entry not found', 'notFound');
  return mapJournal(row);
}

export async function createJournal(userId, data) {
  const normalizedLines = data.lines.map((l) => ({
    accountId: l.accountId,
    debit: roundMoney(l.debit),
    credit: roundMoney(l.credit),
  }));

  const totalDebit = roundMoney(normalizedLines.reduce((acc, l) => acc + l.debit, 0));
  const totalCredit = roundMoney(normalizedLines.reduce((acc, l) => acc + l.credit, 0));

  if (totalDebit <= 0 || totalDebit !== totalCredit) {
    throw badRequest('Total debit must equal total credit and be greater than 0', null, 'unbalancedJournal');
  }

  const created = await prisma.$transaction(async (tx) => {
    const journalNumber = await generateDocumentNumber(tx, 'journalEntry', 'journalNumber', 'JRN');
    return tx.journalEntry.create({
      data: {
        journalNumber,
        entryDate: new Date(data.entryDate),
        reference: data.reference ?? null,
        description: data.description ?? null,
        totalDebit,
        totalCredit,
        status: 'DRAFT',
        createdBy: userId,
        lines: { create: normalizedLines },
      },
      include: {
        lines: { include: { account: { select: { code: true, name: true, type: true } } } },
      },
    });
  });

  return mapJournal(created);
}

export async function postJournal(id) {
  return prisma.$transaction(async (tx) => {
    const journal = await tx.journalEntry.findUnique({
      where: { id },
      include: { lines: { include: { account: true } } },
    });
    if (!journal) throw notFound('Journal entry not found', 'notFound');
    if (journal.status === 'POSTED') {
      throw badRequest('Journal is already posted and cannot be modified', null, 'journalAlreadyPosted');
    }

    const totalDebit = roundMoney(journal.lines.reduce((acc, l) => acc + toNumber(l.debit), 0));
    const totalCredit = roundMoney(journal.lines.reduce((acc, l) => acc + toNumber(l.credit), 0));
    if (totalDebit <= 0 || totalDebit !== totalCredit) {
      throw badRequest('Total debit must equal total credit and be greater than 0', null, 'unbalancedJournal');
    }

    // Normal balance rules: ASSET/EXPENSE increase on Debit; LIABILITY/EQUITY/REVENUE increase on Credit
    for (const line of journal.lines) {
      const debit = toNumber(line.debit);
      const credit = toNumber(line.credit);
      const isDebitNormal = line.account.type === 'ASSET' || line.account.type === 'EXPENSE';
      const delta = roundMoney(isDebitNormal ? debit - credit : credit - debit);

      await tx.account.update({
        where: { id: line.accountId },
        data: { balance: { increment: delta } },
      });
    }

    const updated = await tx.journalEntry.update({
      where: { id },
      data: { status: 'POSTED', postedAt: new Date() },
      include: {
        lines: { include: { account: { select: { code: true, name: true, type: true } } } },
      },
    });

    return mapJournal(updated);
  });
}

export async function getLedger({ accountId, dateFrom, dateTo }) {
  const where = {
    journalEntry: { status: 'POSTED' },
  };
  if (accountId) where.accountId = accountId;
  if (dateFrom || dateTo) {
    where.journalEntry.entryDate = {};
    if (dateFrom) where.journalEntry.entryDate.gte = new Date(dateFrom);
    if (dateTo) where.journalEntry.entryDate.lte = new Date(dateTo);
  }

  const lines = await prisma.journalLine.findMany({
    where,
    include: {
      account: { select: { code: true, name: true, type: true } },
      journalEntry: {
        select: { journalNumber: true, entryDate: true, reference: true, description: true },
      },
    },
    orderBy: [{ journalEntry: { entryDate: 'asc' } }, { createdAt: 'asc' }],
  });

  let runningBalance = 0;
  const entries = lines.map((line) => {
    const debit = toNumber(line.debit);
    const credit = toNumber(line.credit);
    const isDebitNormal = line.account.type === 'ASSET' || line.account.type === 'EXPENSE';
    runningBalance = roundMoney(runningBalance + (isDebitNormal ? debit - credit : credit - debit));

    return {
      id: line.id,
      date: line.journalEntry.entryDate,
      journalNumber: line.journalEntry.journalNumber,
      reference: line.journalEntry.reference,
      description: line.journalEntry.description,
      accountId: line.accountId,
      accountCode: line.account.code,
      accountName: line.account.name,
      debit,
      credit,
      balance: runningBalance,
    };
  });

  return { entries };
}

export async function getReceivablesPayables() {
  const now = new Date();
  const [invoices, bills] = await Promise.all([
    prisma.salesInvoice.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, paidAmount: true, dueDate: true, status: true },
    }),
    prisma.vendorBill.findMany({
      where: { status: { in: ['UNPAID', 'PARTIAL', 'OVERDUE'] } },
      select: { totalAmount: true, paidAmount: true, dueDate: true, status: true },
    }),
  ]);

  let totalReceivables = 0;
  let overdueReceivables = 0;
  for (const inv of invoices) {
    const rem = roundMoney(toNumber(inv.totalAmount) - toNumber(inv.paidAmount));
    totalReceivables = roundMoney(totalReceivables + rem);
    if (inv.status === 'OVERDUE' || new Date(inv.dueDate) < now) {
      overdueReceivables = roundMoney(overdueReceivables + rem);
    }
  }

  let totalPayables = 0;
  let overduePayables = 0;
  for (const bill of bills) {
    const rem = roundMoney(toNumber(bill.totalAmount) - toNumber(bill.paidAmount));
    totalPayables = roundMoney(totalPayables + rem);
    if (bill.status === 'OVERDUE' || new Date(bill.dueDate) < now) {
      overduePayables = roundMoney(overduePayables + rem);
    }
  }

  return { totalReceivables, overdueReceivables, totalPayables, overduePayables };
}
