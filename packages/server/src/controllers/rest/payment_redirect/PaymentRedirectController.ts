import { Controller, Inject } from '@tsed/di';
import { BodyParams, Context, PathParams, QueryParams } from '@tsed/platform-params';
import { PlatformViews } from '@tsed/platform-views';
import { Get, Hidden, Post, Returns, Summary } from '@tsed/schema';

import { ReturnsCapsError } from '../../../errors/ReturnsCapsError.js';
import { IssuerType } from '../../../decorators/IssuerType.js';
import { Locale } from '../../../decorators/Locale.js';
import { AllowedOriginsService } from '../../../services/embed/AllowedOriginsService.js';
import {
  PaymentRedirectQuery,
  PaymentRedirectRequestBody,
  PaymentRedirectRequestResult,
} from '../../../services/payment_redirect/models.js';
import { OidcIssuerTypes } from '../../../services/payment_config/types.js';
import { PaymentRedirectService } from '../../../services/payment_redirect/PaymentRedirectService.js';

@ReturnsCapsError()
@Controller('/payment_redirect')
export class PaymentRedirectController {
  @Inject()
  protected paymentRedirectService!: PaymentRedirectService;

  @Inject()
  protected views!: PlatformViews;

  @Inject()
  protected allowedOriginsService!: AllowedOriginsService;

  @Post('/')
  @Summary('Create a payment and return the provider redirect parameters')
  @Returns(200, PaymentRedirectRequestResult)
  async create(
    @BodyParams() body: PaymentRedirectRequestBody,
    @Locale() locale: string,
    @IssuerType() issuerType: OidcIssuerTypes,
  ): Promise<PaymentRedirectRequestResult> {
    return this.paymentRedirectService.createPaymentRedirect(body, { locale, issuerType });
  }

  @Get('/:paymentId')
  @Post('/:paymentId')
  @Hidden()
  @Summary('Handle payment provider redirect after payment')
  async redirect(
    @PathParams('paymentId') paymentId: string,
    @QueryParams() queryParams: PaymentRedirectQuery,
    @BodyParams() bodyParams: Record<string, any>,
    @Context() ctx: Context,
  ) {
    const params = { ...queryParams, ...bodyParams };
    const { locale, mode, ...redirectParams } = params;

    if (locale) {
      ctx.request.headers['accept-language'] = locale;
    }

    const redirectUrl = await this.paymentRedirectService.handlePaymentRedirect(paymentId, {
      ...redirectParams,
      locale,
    });

    if (mode === 'iframe') {
      // The PSP iframe parent is the CAPS app (same origin) or an allow-listed host (webcomponent embed).
      const targetOrigins = await this.allowedOriginsService.getAllowedOrigins();
      const html = await this.views.render('iframe-redirect.ejs', {
        redirectUrl,
        targetOrigins,
      });

      ctx.response.contentType('text/html; charset=utf-8');
      ctx.response.setHeader(
        'Content-Security-Policy',
        `default-src 'none'; script-src 'unsafe-inline'; ${[
          "frame-ancestors 'self' https://*.clubmed.com",
          ...targetOrigins,
        ].join(' ')}`,
      );

      return html;
    }

    return ctx.response.redirect(302, redirectUrl);
  }
}
