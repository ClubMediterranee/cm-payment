import { BadRequest } from '@tsed/exceptions';

export class PaymentProvidersValidationError extends BadRequest {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentProvidersValidationError';
  }
}
