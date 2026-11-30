import type { BadRequestModel } from '../infra/api/__generated__/index.js';
import type { CapsErrorModel } from './CapsErrorModel.js';

export const TECHNICAL_ERROR = 'TECHNICAL_ERROR';

const CODES_BY_STATUS: Partial<Record<number, string>> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  410: 'GONE',
};

export const toCapsError = (
  status: number,
  body?: BadRequestModel | null,
  message?: string,
): CapsErrorModel => {
  const { error, error_description, errors } = body ?? {};
  const detail = Array.isArray(errors) ? errors[0] : undefined;

  return {
    code: detail?.error_code ?? error?.toUpperCase() ?? CODES_BY_STATUS[status] ?? TECHNICAL_ERROR,
    status,
    message: detail?.error_description ?? error_description ?? message,
  };
};
