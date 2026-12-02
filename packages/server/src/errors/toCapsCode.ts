import type { BadRequestModel } from '../infra/api/__generated__/index.js';

export const TECHNICAL_ERROR = 'TECHNICAL_ERROR';

const CODES_BY_STATUS: Partial<Record<number, string>> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  410: 'GONE',
};

export const toCapsCode = (status: number, body?: BadRequestModel | null): string => {
  const { error, errors } = body ?? {};
  const detail = Array.isArray(errors) ? errors[0] : undefined;

  return detail?.error_code ?? error?.toUpperCase() ?? CODES_BY_STATUS[status] ?? TECHNICAL_ERROR;
};
