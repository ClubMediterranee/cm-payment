import { PlatformTest } from '@tsed/platform-http/testing';

import { PaymentConfigRepository } from './PaymentConfigRepository.js';
import { PaymentConfigService } from './PaymentConfigService.js';
import { OidcIssuerTypes } from './types.js';

describe('PaymentConfigService', () => {
  let service: PaymentConfigService;
  let paymentConfigRepository: PaymentConfigRepository;

  beforeEach(async () => {
    await PlatformTest.create({
      DIRECTUS_URL: 'http://localhost',
      DIRECTUS_API_TOKEN: 'test-token',
    });

    service = await PlatformTest.invoke<PaymentConfigService>(PaymentConfigService);
    paymentConfigRepository =
      await PlatformTest.get<PaymentConfigRepository>(PaymentConfigRepository);
  });

  afterEach(() => PlatformTest.reset());

  describe('getPaymentConfig', () => {
    it('should split boolean configs into feature_flips and the rest into settings', async () => {
      const configurations = [
        { key: 'is_paypal_button_enabled', type: 'boolean', value: true, overrides: [] },
        {
          key: 'days_before_trip_to_allow_free_deposit',
          type: 'number',
          value: 90,
          overrides: [],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(configurations);

      const result = await service.getPaymentConfig({
        locale: 'fr-FR',
        issuerType: OidcIssuerTypes.GM,
      });

      expect(result.feature_flips).toEqual({ is_paypal_button_enabled: true });
      expect(result.settings).toEqual({ days_before_trip_to_allow_free_deposit: 90 });
    });

    it('should return default config values when called without locale or issuer', async () => {
      const configurations = [
        {
          key: 'days_before_trip_to_allow_free_deposit',
          type: 'number',
          value: 90,
          overrides: [{ locale: 'en-US', issuer: 'GM', value: 30 }],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(configurations);

      const result = await service.getPaymentConfig();

      expect(result.settings).toEqual({ days_before_trip_to_allow_free_deposit: 90 });
    });

    it('should resolve override values by locale and issuer', async () => {
      const configurations = [
        {
          key: 'days_before_trip_to_allow_free_deposit',
          type: 'number',
          value: 90,
          overrides: [{ locale: 'en-US', issuer: 'GM', value: 30 }],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(configurations);

      const result = await service.getPaymentConfig({
        locale: 'en-US',
        issuerType: OidcIssuerTypes.GM,
      });

      expect(
        (result.settings as Record<string, unknown>).days_before_trip_to_allow_free_deposit,
      ).toBe(30);
    });
  });

  describe('getPaymentConfig theme', () => {
    const themeConfiguration = (value: unknown, overrides: unknown[] = []) =>
      [{ key: 'theme', type: 'string', value, overrides }] as never;

    it('should expose the theme in settings', async () => {
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(
        themeConfiguration('legacy'),
      );

      const result = await service.getPaymentConfig();

      expect(result.settings).toEqual({ theme: 'legacy' });
    });

    it('should resolve the theme override by locale and issuer', async () => {
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(
        themeConfiguration('legacy', [{ locale: 'fr-FR', issuer: 'GM', value: 'current' }]),
      );

      const result = await service.getPaymentConfig({
        locale: 'fr-FR',
        issuerType: OidcIssuerTypes.GM,
      });

      expect(result.settings.theme).toBe('current');
    });

    it('should omit a theme that is neither legacy nor current', async () => {
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(
        themeConfiguration('modern'),
      );

      const result = await service.getPaymentConfig();

      expect(result.settings).toEqual({});
    });

    it('should omit an invalid theme override and not fall back to the default', async () => {
      vi.spyOn(paymentConfigRepository, 'getConfigurations').mockResolvedValue(
        themeConfiguration('current', [{ locale: 'fr-FR', issuer: 'GM', value: 42 }]),
      );

      const result = await service.getPaymentConfig({
        locale: 'fr-FR',
        issuerType: OidcIssuerTypes.GM,
      });

      expect(result.settings).toEqual({});
    });
  });

  describe('getContent', () => {
    it('should nest the locale values by key and fall back to en-US', async () => {
      vi.spyOn(paymentConfigRepository, 'getContents').mockResolvedValue([
        { key: 'cgv.heading', type: 'string', values: { 'en-US': 'Terms', 'fr-FR': 'CGV' } },
        { key: 'cgv.terms', type: 'string', values: { 'en-US': 'I accept' } },
        { key: 'submit.label', type: 'string', values: {} },
      ]);

      const result = await service.getContent('fr-FR');

      expect(paymentConfigRepository.getContents).toHaveBeenCalledWith(['fr-FR', 'en-US']);
      expect(result).toEqual({ cgv: { heading: 'CGV', terms: 'I accept' } });
    });

    it('should parse the values according to their type', async () => {
      vi.spyOn(paymentConfigRepository, 'getContents').mockResolvedValue([
        { key: 'flags.enabled', type: 'boolean', values: { 'fr-FR': 'true' } },
        { key: 'limits.max', type: 'number', values: { 'fr-FR': '42' } },
      ]);

      const result = await service.getContent('fr-FR');

      expect(result).toEqual({ flags: { enabled: true }, limits: { max: 42 } });
    });

    it('should return an empty object when there is no content', async () => {
      vi.spyOn(paymentConfigRepository, 'getContents').mockResolvedValue([]);

      const result = await service.getContent('fr-FR');

      expect(result).toEqual({});
    });
  });

  describe('getErrorMessage', () => {
    const mockContents = () =>
      vi.spyOn(paymentConfigRepository, 'getContents').mockResolvedValue([
        {
          key: 'errors.codes.INVALID_AMOUNT',
          type: 'string',
          values: { 'en-US': 'Wrong amount', 'fr-FR': 'Montant incorrect' },
        },
        { key: 'errors.default', type: 'string', values: { 'en-US': 'Something went wrong' } },
      ]);

    it('should return the wording of the code in the locale', async () => {
      mockContents();

      expect(await service.getErrorMessage('fr-FR', 'INVALID_AMOUNT')).toBe('Montant incorrect');
    });

    it('should fall back on the default wording for an unknown code', async () => {
      mockContents();

      expect(await service.getErrorMessage('fr-FR', 'NEW_CODE')).toBe('Something went wrong');
    });

    it('should still answer when the content is unavailable', async () => {
      vi.spyOn(paymentConfigRepository, 'getContents').mockRejectedValue(new Error('down'));

      expect(await service.getErrorMessage('fr-FR', 'INVALID_AMOUNT')).toBe(
        'An error occurred, please try again later.',
      );
    });
  });

  describe('getPaymentProvidersConfig', () => {
    it('returns all providers and exposes allowed_actions from the resolved variant', async () => {
      const providers = [
        {
          id: 'MCYBERSOURCE',
          default_display_type: 'hosted_field',
          variants: [
            { locale: null, allowed_actions: ['PAYMENT_RESA'], settings: [], validation: {} },
          ],
        },
        {
          id: 'MHIPAY',
          default_display_type: 'redirect',
          variants: [{ locale: null, allowed_actions: [], settings: [], validation: {} }],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue(providers);

      const result = await service.getPaymentProvidersConfig({ locale: 'fr-FR' });

      expect(Object.keys(result)).toEqual(['MCYBERSOURCE', 'MHIPAY']);
      expect(result.MCYBERSOURCE.allowed_actions).toEqual(['PAYMENT_RESA']);
      expect(result.MHIPAY.allowed_actions).toEqual([]);
      expect('is_active' in result.MCYBERSOURCE).toBe(false);
    });

    it('exposes the logos of the resolved variant and defaults to none', async () => {
      const providers = [
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            { locale: null, allowed_actions: [], logos: ['Visa'], settings: [], validation: {} },
            { locale: 'fr-FR', allowed_actions: [], logos: ['CB'], settings: [], validation: {} },
          ],
        },
        {
          id: 'MUPLIFT',
          default_display_type: 'third_party_iframe',
          variants: [
            { locale: null, allowed_actions: [], logos: [], settings: [], validation: {} },
          ],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue(providers);

      const result = await service.getPaymentProvidersConfig({ locale: 'fr-FR' });

      expect(result.MHIPAY.logos).toEqual(['CB']);
      expect(result.MUPLIFT.logos).toEqual([]);
    });

    it('resolves the locale-specific variant settings over the global one', async () => {
      const providers = [
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            {
              locale: null,
              allowed_actions: ['PAYMENT_RESA'],
              settings: [{ key: 'script_url', value: 'https://global/s.js' }],
              validation: {},
            },
            {
              locale: 'fr-FR',
              allowed_actions: ['PAYMENT_RESA', 'PAYMENT_SOLDE'],
              settings: [{ key: 'username', value: 'user-fr' }],
              validation: {},
            },
          ],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue(providers);

      const result = await service.getPaymentProvidersConfig({ locale: 'fr-FR' });

      expect(result.MHIPAY.settings).toEqual({
        script_url: 'https://global/s.js',
        username: 'user-fr',
      });
      expect(result.MHIPAY.allowed_actions).toEqual(['PAYMENT_RESA', 'PAYMENT_SOLDE']);
    });

    it('falls back to the global variant when no locale-specific variant exists', async () => {
      const providers = [
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            {
              locale: null,
              allowed_actions: ['PAYMENT_RESA'],
              settings: [{ key: 'script_url', value: 'https://global/s.js' }],
              validation: {},
            },
          ],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue(providers);

      const result = await service.getPaymentProvidersConfig({ locale: 'fr-FR' });

      expect(result.MHIPAY.settings).toEqual({ script_url: 'https://global/s.js' });
      expect(result.MHIPAY.allowed_actions).toEqual(['PAYMENT_RESA']);
    });

    it('returns empty allowed_actions when no variant matches the locale', async () => {
      const providers = [
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            {
              locale: 'en-US',
              allowed_actions: ['PAYMENT_RESA'],
              settings: [],
              validation: {},
            },
          ],
        },
      ] as never;
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue(providers);

      const result = await service.getPaymentProvidersConfig({ locale: 'fr-FR' });

      expect(result.MHIPAY.allowed_actions).toEqual([]);
    });
  });

  describe('getPaymentProvidersConfig - provider configuration', () => {
    const buildConfig = async (provider: unknown, locale: string, issuerType?: OidcIssuerTypes) => {
      vi.spyOn(paymentConfigRepository, 'getProviders').mockResolvedValue([provider] as never);
      const result = await service.getPaymentProvidersConfig({ locale, issuerType });
      return result[(provider as { id: string }).id];
    };

    it('converts the settings array to an object', async () => {
      const config = await buildConfig(
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            {
              locale: null,
              allowed_actions: ['PAYMENT_RESA'],
              settings: [{ key: 'script_url', value: 'https://example.com/s.js' }],
              validation: {},
            },
          ],
        },
        'fr-FR',
      );

      expect(config).toEqual({
        display_type: 'hosted_field',
        confirmation_strategy: 'status',
        logos: [],
        requires_contact_choice: false,
        allowed_actions: ['PAYMENT_RESA'],
        settings: { script_url: 'https://example.com/s.js' },
      });
    });

    it('defaults confirmation_strategy to status when the provider has none', async () => {
      const config = await buildConfig(
        {
          id: 'MHIPAY',
          default_display_type: 'redirect',
          variants: [
            { locale: null, allowed_actions: ['PAYMENT_RESA'], settings: [], validation: {} },
          ],
        },
        'fr-FR',
      );

      expect(config.confirmation_strategy).toBe('status');
    });

    it('exposes confirmation_strategy from the provider', async () => {
      const config = await buildConfig(
        {
          id: 'MHIPAY',
          default_display_type: 'redirect',
          confirmation_strategy: 'notify',
          variants: [
            { locale: null, allowed_actions: ['PAYMENT_RESA'], settings: [], validation: {} },
          ],
        },
        'fr-FR',
      );

      expect(config.confirmation_strategy).toBe('notify');
    });

    it('exposes validation fields from variants', async () => {
      const config = await buildConfig(
        {
          id: 'MHIPAY',
          default_display_type: 'hosted_field',
          variants: [
            {
              locale: null,
              allowed_actions: ['PAYMENT_RESA'],
              settings: [{ key: 'script_url', value: 'https://example.com/s.js' }],
              validation: { requires_token: true },
            },
          ],
        },
        'fr-FR',
      );

      expect(config.display_type).toBe('hosted_field');
      expect(config.settings).toEqual({ script_url: 'https://example.com/s.js' });
      expect(config.requires_token).toBe(true);
    });

    it('resolves requires_contact_choice to true when the issuer is in the configured list', async () => {
      const provider = {
        id: 'EVOXPAY',
        default_display_type: 'redirect',
        variants: [
          {
            locale: null,
            allowed_actions: ['PAYMENT_RESA'],
            settings: [],
            validation: { requires_contact_choice: ['GO', 'PARTNERS'] },
          },
        ],
      };

      expect(
        (await buildConfig(provider, 'fr-FR', OidcIssuerTypes.GO)).requires_contact_choice,
      ).toBe(true);
      expect(
        (await buildConfig(provider, 'fr-FR', OidcIssuerTypes.PARTNERS)).requires_contact_choice,
      ).toBe(true);
    });

    it('resolves requires_contact_choice to false when the issuer is not listed or absent', async () => {
      const provider = {
        id: 'EVOXPAY',
        default_display_type: 'redirect',
        variants: [
          {
            locale: null,
            allowed_actions: ['PAYMENT_RESA'],
            settings: [],
            validation: { requires_contact_choice: ['GO', 'PARTNERS'] },
          },
        ],
      };

      expect(
        (await buildConfig(provider, 'fr-FR', OidcIssuerTypes.GM)).requires_contact_choice,
      ).toBe(false);
      expect((await buildConfig(provider, 'fr-FR')).requires_contact_choice).toBe(false);
    });

    it('resolves requires_contact_choice to false when no list is configured', async () => {
      const provider = {
        id: 'EVOXPAY',
        default_display_type: 'redirect',
        variants: [
          { locale: null, allowed_actions: ['PAYMENT_RESA'], settings: [], validation: {} },
        ],
      };

      expect(
        (await buildConfig(provider, 'fr-FR', OidcIssuerTypes.GO)).requires_contact_choice,
      ).toBe(false);
    });
  });
});
