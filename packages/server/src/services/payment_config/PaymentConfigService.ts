import { Inject, Service } from '@tsed/di';
import set from 'lodash/set.js';

import { DEFAULT_ERROR_MESSAGE, FALLBACK_CONTENT_LOCALE } from './constants.js';
import { PaymentConfigRepository } from './PaymentConfigRepository.js';
import { configMatchRules, findByRules, providerMatchRules } from './resolvers.js';
import {
  isCapsTheme,
  OidcIssuerTypes,
  PaymentConfigSettings,
  PaymentFeatureFlips,
} from './types.js';

@Service()
export class PaymentConfigService {
  @Inject()
  protected paymentConfigRepository!: PaymentConfigRepository;

  async getPaymentConfig({
    issuerType,
    locale,
  }: {
    issuerType?: OidcIssuerTypes;
    locale?: string;
  } = {}): Promise<{ feature_flips: PaymentFeatureFlips; settings: PaymentConfigSettings }> {
    const configurations = await this.paymentConfigRepository.getConfigurations();

    const feature_flips: PaymentFeatureFlips = {};
    const settings: PaymentConfigSettings = {};

    for (const config of configurations) {
      const override = findByRules(
        config.overrides,
        configMatchRules({ locale, issuer: issuerType }),
      );
      const value = override ? override.value : config.value;

      if (config.key === 'theme' && !isCapsTheme(value)) {
        continue;
      }

      if (config.type === 'boolean') {
        (feature_flips as Record<string, boolean>)[config.key] = value as boolean;
      } else {
        (settings as Record<string, unknown>)[config.key] = value;
      }
    }

    return { feature_flips, settings };
  }

  async getContent(locale: string): Promise<Record<string, unknown>> {
    const contents = await this.paymentConfigRepository.getContents([
      locale,
      FALLBACK_CONTENT_LOCALE,
    ]);

    return contents.reduce<Record<string, unknown>>((content, { key, type, values }) => {
      const value = values[locale] ?? values[FALLBACK_CONTENT_LOCALE];

      if (value == null) {
        return content;
      }

      return set(
        content,
        key,
        type === 'boolean' ? value === 'true' : type === 'number' ? Number(value) : value,
      );
    }, {});
  }

  async getErrorMessage(locale: string, code: string): Promise<string> {
    const { errors } = (await this.getContent(locale).catch(() => ({}))) as {
      errors?: { codes?: Record<string, string>; default?: string };
    };

    return errors?.codes?.[code] ?? errors?.default ?? DEFAULT_ERROR_MESSAGE;
  }

  async getPaymentProvidersConfig({
    locale,
    issuerType,
  }: {
    locale: string;
    issuerType?: OidcIssuerTypes;
  }) {
    const providers = await this.paymentConfigRepository.getProviders();

    return Object.fromEntries(
      providers.map((provider) => {
        const global = provider.variants.find((v) => v.locale === null);
        const local = provider.variants.find((v) => v.locale === locale);
        const resolved = findByRules(provider.variants, providerMatchRules({ locale }));

        const settings = [...(global?.settings || []), ...(local?.settings || [])].reduce<
          Record<string, string>
        >((acc, setting) => ({ ...acc, [setting.key]: setting.value }), {});

        const validation = { ...global?.validation, ...local?.validation };

        return [
          provider.id,
          {
            ...global?.validation,
            allowed_actions: resolved?.allowed_actions ?? [],
            requires_contact_choice: (validation.requires_contact_choice ?? []).includes(
              issuerType!,
            ),
            settings,
            display_type: provider.default_display_type,
            confirmation_strategy: provider.confirmation_strategy ?? 'status',
            logos: resolved?.logos ?? [],
          },
        ] as const;
      }),
    );
  }
}
