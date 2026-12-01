import { CapsApiError } from '@clubmed/caps';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import App from './App';

const failure = vi.hoisted(() => ({ error: undefined as unknown }));

vi.mock('./providers/RootProvider', () => ({
  RootProviders: () => {
    throw failure.error;
  },
}));
vi.mock('./Router', () => ({ Router: () => null }));

describe('App', () => {
  it('shows the translated message of an API error', () => {
    failure.error = new CapsApiError('NOT_FOUND', 404, 'Booking not found');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Booking not found' })).toBeTruthy();
  });

  it('falls back to a generic message for any other error', () => {
    failure.error = new Error('boom');
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeTruthy();
  });
});
