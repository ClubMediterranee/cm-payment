import { Inject } from '@tsed/di';
import { Exception } from '@tsed/exceptions';
import { Catch, type ExceptionFilterMethods } from '@tsed/platform-exceptions';
import type { PlatformContext } from '@tsed/platform-http';

import { DEFAULT_LOCALE } from '../services/payment_config/constants.js';
import { PaymentConfigService } from '../services/payment_config/PaymentConfigService.js';
import { toCapsCode } from './toCapsCode.js';

@Catch(Exception, Error)
export class CapsErrorFilter implements ExceptionFilterMethods<Error> {
  @Inject()
  protected paymentConfigService!: PaymentConfigService;

  async catch(error: Error, ctx: PlatformContext) {
    const { status, body } = error instanceof Exception ? error : { status: 500, body: undefined };
    const code = toCapsCode(status, body);
    const [acceptLanguage] = [ctx.request.headers['accept-language']].flat();
    const locale = acceptLanguage || DEFAULT_LOCALE;

    ctx.response
      .status(status)
      .contentType('application/json')
      .body({ code, message: await this.paymentConfigService.getErrorMessage(locale, code) });
  }
}
