import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { unauthorized } from '../utils/errors.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw unauthorized('Authentication required', 'unauthorized');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw unauthorized('Authentication required', 'unauthorized');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  } catch {
    throw unauthorized('Invalid or expired token', 'invalidToken');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      permissions: true,
      status: true,
      avatar: true,
    },
  });

  if (!user || user.status !== 'ACTIVE') {
    throw unauthorized('Invalid or expired token', 'invalidToken');
  }

  req.user = user;
  next();
});
