import {
  APP_CONFIG,
  ERROR_CODES,
  type ErrorCode,
  type FieldError,
  type ProblemDetails,
  type QuotaType,
} from '../contracts/common.js';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly errors?: FieldError[];
  public readonly quotaType?: QuotaType;

  constructor(
    statusCode: number,
    code: ErrorCode,
    message: string,
    errors?: FieldError[],
    quotaType?: QuotaType,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
    this.quotaType = quotaType;
  }
}

export function buildProblemDetails(
  status: number,
  code: ErrorCode,
  title: string,
  detail: string,
  requestId?: string,
  errors?: FieldError[],
  quotaType?: QuotaType,
): ProblemDetails {
  return {
    type: `${APP_CONFIG.ERROR_TYPE_BASE}/${code}`,
    title,
    status,
    detail,
    code,
    ...(quotaType ? { quotaType } : {}),
    ...(requestId ? { requestId } : {}),
    ...(errors && errors.length > 0 ? { errors } : {}),
  };
}

export function registerErrorHandler(
  error: FastifyError | AppError | ZodError | Error,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (error instanceof AppError) {
    return reply
      .code(error.statusCode)
      .type('application/problem+json')
      .send(
        buildProblemDetails(
          error.statusCode,
          error.code,
          error.name,
          error.message,
          request.id,
          error.errors,
          error.quotaType,
        ),
      );
  }

  if (error instanceof ZodError) {
    const fieldErrors: FieldError[] = error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return reply
      .code(400)
      .type('application/problem+json')
      .send(
        buildProblemDetails(
          400,
          ERROR_CODES.VALIDATION_ERROR,
          'Validation Failed',
          'One or more fields failed validation.',
          request.id,
          fieldErrors,
        ),
      );
  }

  const statusCode =
    'statusCode' in error && typeof error.statusCode === 'number'
      ? error.statusCode
      : 500;

  if (statusCode >= 500) {
    request.log.error({ err: error }, 'Unhandled server error');
  }

  const code =
    statusCode === 404
      ? ERROR_CODES.NOT_FOUND
      : statusCode === 429
        ? ERROR_CODES.RATE_LIMITED
        : ERROR_CODES.INTERNAL_ERROR;

  return reply
    .code(statusCode)
    .type('application/problem+json')
    .send(
      buildProblemDetails(
        statusCode,
        code,
        statusCode >= 500 ? 'Internal Server Error' : 'Request Error',
        statusCode >= 500 ? 'An unexpected error occurred.' : error.message,
        request.id,
      ),
    );
}
