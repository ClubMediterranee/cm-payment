import type { CapsEmbedError } from '../embed/shared';
import type { Content } from '../types/Content';

export const TECHNICAL_ERROR = 'TECHNICAL_ERROR';

export class CapsApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message?: string) {
    super(message ?? code);
    this.name = 'CapsApiError';
    this.code = code;
    this.status = status;
  }
}

const getErrorCode = (error: unknown) => (error instanceof CapsApiError ? error.code : undefined);

export const getErrorMessage = ({ errors }: Content, error: unknown): string => {
  const code = getErrorCode(error);
  return (code && errors[code]) || errors.default;
};

export const toFlowError = (content: Content, error: unknown): CapsEmbedError => ({
  code: 'FLOW_ERROR',
  reason: getErrorCode(error),
  message: getErrorMessage(content, error),
});
