import type { CapsErrorModel } from '../__generated__/bff/index.schemas';
import { getPaymentConfig } from '../providers/PaymentConfigProvider';
import type { CapsSettings } from '../types/CapsSettings';
import { CapsApiError, TECHNICAL_ERROR } from './apiError';

export type FetcherConfig = Pick<CapsSettings, 'locale' | 'oidc' | 'api'>;

export const fetcher = async <T>({
  baseUrl,
  url,
  method,
  params = {},
  headers,
  data,
  config,
}: {
  baseUrl?: string;
  url: string;
  method: string;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  data?: unknown;
  config?: FetcherConfig;
}): Promise<T> => {
  const {
    locale,
    oidc: { accessToken, issuerType },
    api: { apiKey, url: baseApiUrl },
  } = config ?? getPaymentConfig();

  const queryParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined) {
      queryParams.append(key, value === null ? 'null' : value.toString());
    }
  });

  const endpoint = `${baseUrl || baseApiUrl || ''}${url}?${queryParams.toString()}`;

  const opts = {
    method,
    headers: {
      accept: 'application/json',
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      'accept-language': locale,
      'x-issuer-type': issuerType,
      ...headers,
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  };

  const response = await fetch(endpoint, opts);

  if (!response.ok) {
    const { code, message }: Partial<CapsErrorModel> = await response.json().catch(() => ({}));

    throw new CapsApiError(code ?? TECHNICAL_ERROR, response.status, message);
  }

  return response.json();
};
