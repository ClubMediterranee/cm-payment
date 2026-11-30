import { fireEvent, render, waitFor } from '@testing-library/react';

import { defaultContent } from '../../content/default';
import { CapsApiError } from '../../utils/apiError';
import { FlowErrorFallback } from './FlowErrorFallback';

describe('FlowErrorFallback', () => {
  it('reports a flow loading error and lets the user retry', async () => {
    const onError = vi.fn();
    const resetErrorBoundary = vi.fn();
    const { getByRole } = render(
      <FlowErrorFallback error="boom" resetErrorBoundary={resetErrorBoundary} onError={onError} />,
    );

    expect(getByRole('alert').textContent).toContain(defaultContent.errors.default);
    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith({
        code: 'FLOW_ERROR',
        reason: undefined,
        message: defaultContent.errors.default,
      }),
    );

    fireEvent.click(getByRole('button', { name: defaultContent.errors.retry }));
    expect(resetErrorBoundary).toHaveBeenCalledTimes(1);
  });

  it('shows the wording of the API error code and works without a listener', async () => {
    const onError = vi.fn();
    const error = new CapsApiError('PRICE_INAPPLICABLE', 409);
    const { getByRole, rerender } = render(
      <FlowErrorFallback error={error} resetErrorBoundary={vi.fn()} onError={onError} />,
    );

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith({
        code: 'FLOW_ERROR',
        reason: 'PRICE_INAPPLICABLE',
        message: defaultContent.errors.PRICE_INAPPLICABLE,
      }),
    );

    rerender(<FlowErrorFallback error={error} resetErrorBoundary={vi.fn()} />);
    expect(getByRole('alert').textContent).toContain(defaultContent.errors.PRICE_INAPPLICABLE);
  });
});
