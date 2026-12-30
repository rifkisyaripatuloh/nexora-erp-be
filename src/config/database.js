import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__nexoraPrisma ||
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

// Reuse PrismaClient across warm serverless invocations (e.g. Vercel)
globalForPrisma.__nexoraPrisma = prisma;
