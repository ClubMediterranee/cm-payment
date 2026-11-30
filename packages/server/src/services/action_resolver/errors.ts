import { BadRequest } from '@tsed/exceptions';

export class ActionResolverValidationError extends BadRequest {
  constructor(message: string) {
    super(message);
    this.name = 'ActionResolverValidationError';
  }
}
