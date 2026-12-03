import type { RefObject } from 'react';
import { useEffect, useRef } from 'react';

import { useFormCallbacks } from '../contexts/FormCallbacksContext';
import { errorEvent, loadEndEvent, loadEvent, submitEvent } from '../embed/shared/events';
import { toPaymentError } from '../utils/apiError';
import { focusFirstError } from '../utils/focusFirstError';
import { loadPaymentProviderUrl } from '../utils/loadPaymentProviderUrl';
import { usePaymentRedirect } from './data/usePaymentRedirect';
import { useTokenRetry } from './useTokenRetry';
import { useCapsConfigContext } from './utils/useCapsConfigContext';
import { useFormContext } from './utils/useForm';
import { useProviderIntegrationMode } from './utils/useProviderIntegrationMode';
import { useWatchedPaymentProvider } from './utils/useWatchedPaymentProvider';

export type UsePaymentSubmitParams = {
  targetIframe?: RefObject<HTMLIFrameElement>;
};

export const usePaymentSubmit = ({ targetIframe }: UsePaymentSubmitParams = {}) => {
  const { onEvent } = useFormCallbacks();
  const { content } = useCapsConfigContext();
  const methods = useFormContext();
  const { iframe, custom } = useProviderIntegrationMode();
  const watchedPaymentProvider = useWatchedPaymentProvider();

  const { mutate, ...mutationProps } = usePaymentRedirect({
    onError: (error) => {
      onEvent?.(errorEvent(toPaymentError(content, error)));
    },
    onSuccess: ({ redirect }) => {
      if (custom) return;
      loadPaymentProviderUrl(redirect, targetIframe);
    },
    onLoadEnd: () => onEvent?.(loadEndEvent),
    skipLoadEndOnSuccess: !custom,
  });

  const { isPending } = mutationProps;

  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const { handleTokenValidationError } = useTokenRetry({
    onRetry: () => mutate(methods.getValues()),
  });

  useEffect(() => {
    if (isPending && !iframe) {
      onEventRef.current?.(loadEvent);
    }
  }, [iframe, isPending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    const root = e?.target instanceof Element ? e.target : document;

    await methods.handleSubmit(
      (data) => {
        onEvent?.(
          submitEvent({
            provider_id: data.provider_id,
            amount: Number(data.amount),
            currency: data.currency,
            category_payment_method: watchedPaymentProvider?.category_payment_method ?? '',
            payment_count:
              Object.values(watchedPaymentProvider?.payment_conditions ?? {})
                .flat()
                .find(({ id }) => id === data.payment_condition_id)?.payment_count || null,
          }),
        );
        mutate(data);
      },
      (errors) => {
        handleTokenValidationError(errors);
        focusFirstError(root);
      },
    )(e);
  };

  return { handleSubmit, ...mutationProps };
};
