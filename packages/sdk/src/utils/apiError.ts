import type { CapsPaymentError } from '../embed/shared';
import type { Content } from '../types/Content';

export const TECHNICAL_ERROR = 'TECHNICAL_ERROR';

export class CapsApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly userMessage?: string;

  constructor(code: string, status: number, userMessage?: string) {
    super(userMessage ?? code);
    this.name = 'CapsApiError';
    this.code = code;
    this.status = status;
    this.userMessage = userMessage;
  }
}

const getErrorCode = (error: unknown) => (error instanceof CapsApiError ? error.code : undefined);

export const getErrorMessage = ({ errors }: Content, error: unknown): string =>
  (error instanceof CapsApiError && error.userMessage) || errors.default;

export const toPaymentError = (content: Content, error: unknown): CapsPaymentError => ({
  code: getErrorCode(error) ?? TECHNICAL_ERROR,
  message: getErrorMessage(content, error),
});
