import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { resolvedJwtSecret } from '../config/env.js';
import { ApiError } from './errors.js';
import type { AuthenticatedRequest } from '../types.js';

type TokenPayload = { sub: string; displayName: string; email: string };

export function authMiddleware(request: AuthenticatedRequest, _response: Response, next: NextFunction) {
  const token = request.cookies?.intentguard_session as string | undefined;
  if (!token) return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication is required.'));
  try {
    const payload = jwt.verify(token, resolvedJwtSecret) as TokenPayload;
    request.authUser = { id: payload.sub, displayName: payload.displayName, email: payload.email };
    next();
  } catch {
    next(new ApiError(401, 'INVALID_SESSION', 'The session is invalid or expired.'));
  }
}

export function signSession(user: { id: string; displayName: string; email: string }) {
  return jwt.sign(
    { sub: user.id, displayName: user.displayName, email: user.email },
    resolvedJwtSecret,
    { expiresIn: '8h', issuer: 'intentguard' },
  );
}
