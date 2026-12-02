import { useEffect } from 'react';
import type { FallbackProps } from 'react-error-boundary';

import type { CapsPaymentError } from '../../embed/shared';
import { useCapsConfigContext } from '../../hooks/utils/useCapsConfigContext';
import { getErrorMessage, toPaymentError } from '../../utils/apiError';

export function FlowErrorFallback({
  error,
  resetErrorBoundary,
  onError,
}: FallbackProps & { onError?: (error: CapsPaymentError) => void }) {
  const { content } = useCapsConfigContext();

  useEffect(() => {
    onError?.(toPaymentError(content, error));
  }, [error]);

  return (
    <div className="p-40 text-center" role="alert">
      <h2 className="text-b2 font-semibold text-red mb-16">{content.errors.title}</h2>
      <p className="text-b4 text-middleGrey mb-16">{getErrorMessage(content, error)}</p>
      <button type="button" className="underline font-semibold" onClick={resetErrorBoundary}>
        {content.errors.retry}
      </button>
    </div>
  );
}
