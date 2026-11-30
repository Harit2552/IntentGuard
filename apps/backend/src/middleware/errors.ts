import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export function notFound(_request: Request, response: Response) {
  response.status(404).json({
    error: { code: 'NOT_FOUND', message: 'The requested resource was not found.', requestId: cryptoRequestId() },
  });
}

export function errorHandler(error: unknown, _request: Request, response: Response, next: NextFunction) {
  if (response.headersSent) return next(error);
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join('.') || 'body';
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    response.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Request validation failed.', fieldErrors, requestId: cryptoRequestId() },
    });
    return;
  }
  if (error instanceof ApiError) {
    response.status(error.status).json({
      error: { code: error.code, message: error.message, fieldErrors: error.fieldErrors, requestId: cryptoRequestId() },
    });
    return;
  }
  console.error(error);
  response.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.', requestId: cryptoRequestId() },
  });
}

function cryptoRequestId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
