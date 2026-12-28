import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { env } from '../config/env.ts';

export class HttpError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      ...(err.code ? { code: err.code } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      error: firstIssue?.message || 'Invalid request input.',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Invalid resource identifier.' });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed.';
    res.status(400).json({ error: firstMsg });
    return;
  }

  const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoErr && mongoErr.code === 11000) {
    const field = Object.keys(mongoErr.keyPattern || {})[0] || 'value';
    if (field === 'email') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (field === 'shortCode') {
      res.status(409).json({ error: 'That custom alias is already in use. Please choose another.' });
      return;
    }
    res.status(409).json({ error: `Duplicate ${field}. Please use a different value.` });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error.';
  console.error('[Linklytics Error]', err);
  res.status(500).json({
    error: env.isProduction ? 'An unexpected server error occurred.' : message,
  });
}
