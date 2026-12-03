import { Controller, Inject } from '@tsed/di';
import { Get, Returns, Summary } from '@tsed/schema';

import { ReturnsCapsError } from '../../../errors/ReturnsCapsError.js';
import { IssuerType } from '../../../decorators/IssuerType.js';
import { Locale } from '../../../decorators/Locale.js';
import { PaymentConfig } from '../../../services/payment_config/models.js';
import { PaymentConfigService } from '../../../services/payment_config/PaymentConfigService.js';
import { OidcIssuerTypes } from '../../../services/payment_config/types.js';

@ReturnsCapsError()
@Controller('/payment_config')
export class PaymentConfigController {
  @Inject()
  protected paymentConfigService!: PaymentConfigService;

  @Get('/')
  @Summary('Get payment configuration for a given locale and issuer type')
  @Returns(200, PaymentConfig)
  async getPaymentConfig(@Locale() locale: string, @IssuerType() issuerType: OidcIssuerTypes) {
    return this.paymentConfigService.getPaymentConfig({ locale, issuerType });
  }
}
