import { act, render, screen } from '@testing-library/react';

import { content } from '../__fixtures__/content';
import { PaymentPage } from './PaymentPage';

const formProps = vi.fn();
const queryParams = vi.hoisted(() => ({ current: {} as Record<string, string> }));
const theme = vi.hoisted(() => ({ current: 'legacy' }));

vi.mock('@clubmed/caps', () => ({
  useDisclosure: () => ({ isOpen: false, onOpen: vi.fn(), onClose: vi.fn() }),
  CapsPaymentForm: (props: unknown) => {
    formProps(props);
    return <button type="submit">Payer</button>;
  },
}));

vi.mock('../components/Stay', () => ({
  Stay: () => <div data-testid="stay" />,
  StayPlaceholder: () => <div />,
}));
vi.mock('../components/StayV2', () => ({
  StayV2: () => <div data-testid="stay-v2" />,
}));
vi.mock('../hooks/useStay', () => ({ useStay: () => ({ status: 'success', stay: {} }) }));
vi.mock('../hooks/useTheme', () => ({ useTheme: () => theme.current }));
vi.mock('../hooks/useContent', async () => {
  const { content } = await import('../__fixtures__/content');
  return { useContent: () => content };
});
vi.mock('../hooks/useQueryParams', () => ({ useQueryParams: () => queryParams.current }));
vi.mock('../providers/AppProvider', () => ({
  useAppContext: () => ({
    id: '123',
    type: 'booking',
    api: { url: 'https://caps.example', apiKey: 'key' },
    oidc: { issuerType: 'GM', accessToken: 'token' },
    values: { locale: 'fr-FR', callbackUrl: 'https://host/cb' },
  }),
}));
vi.mock('./LoadingPage', () => ({ LoadingPage: () => <div data-testid="loading" /> }));

describe('PaymentPage', () => {
  afterEach(() => {
    vi.clearAllMocks();
    queryParams.current = {};
    theme.current = 'legacy';
  });

  it('shows the ticket next to the form with the current theme', () => {
    theme.current = 'current';
    render(<PaymentPage />);

    const title = screen.getByRole('heading', { level: 2, name: 'Payment' });
    expect(title.parentElement!.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
    expect(screen.getByTestId('stay-v2')).toBeTruthy();
    expect(screen.queryByTestId('stay')).toBeNull();
    expect(formProps.mock.lastCall![0]).toEqual(
      expect.objectContaining({ theme: 'current', slots: { donation: null } }),
    );
  });

  it('keeps the legacy stay card and the form in the legacy theme', () => {
    render(<PaymentPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Payment' })).toBeTruthy();
    expect(screen.getByTestId('stay')).toBeTruthy();
    expect(screen.queryByTestId('stay-v2')).toBeNull();
    expect(formProps.mock.lastCall![0]).toEqual(
      expect.objectContaining({ theme: 'legacy', slots: undefined }),
    );
  });

  it('passes the CMS content to the form', () => {
    render(<PaymentPage />);

    expect(formProps.mock.lastCall![0]).toEqual(
      expect.objectContaining({ content: content.content }),
    );
  });

  it('displays the payment error reported by the form', () => {
    Element.prototype.scrollIntoView = vi.fn();
    render(<PaymentPage />);

    act(() =>
      formProps.mock.lastCall![0].onEvent({
        action: '',
        name: 'error',
        data: { code: 'TECHNICAL_ERROR', message: 'Payment refused' },
      }),
    );

    expect(screen.getByText('Payment refused')).toBeTruthy();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });
});
