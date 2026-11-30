import { BadRequest, NotFound } from '@tsed/exceptions';

export class PaymentScheduleValidationError extends BadRequest {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentScheduleValidationError';
  }
}

export class PaymentScheduleNotFoundError extends NotFound {
  constructor(id: string | number) {
    super(`No payment schedule found for id: ${id}`);
    this.name = 'PaymentScheduleNotFoundError';
  }
}

export class UnsupportedActionError extends BadRequest {
  constructor(action: string) {
    super(`Unsupported action: ${action}`);
    this.name = 'UnsupportedActionError';
  }
}
