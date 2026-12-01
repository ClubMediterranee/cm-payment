import { MAX_WAIT_MS } from './constants.js';

export type MaxWaitOptions = {
  /** Total waiting time allowed between attempts (`MAX_WAIT_MS` by default). */
  maxWaitMs?: number;
  /** Called when the maximum wait stops the attempts. */
  onMaxWaitReached?: (info: { attempts: number; elapsedMs: number }) => void;
};

/**
 * Starts the clock of a maximum wait. The returned `wait(attempts)` sleeps `delay` and resolves `true`, or resolves
 * `false` (after calling `onMaxWaitReached`) when that sleep would exceed the maximum wait.
 */
export const startMaxWait = (
  delay: number,
  { maxWaitMs = MAX_WAIT_MS, onMaxWaitReached }: MaxWaitOptions = {},
) => {
  const startedAt = Date.now();

  return async (attempts: number) => {
    const elapsedMs = Date.now() - startedAt;

    if (elapsedMs + delay > maxWaitMs) {
      onMaxWaitReached?.({ attempts, elapsedMs });

      return false;
    }

    await new Promise((resolve) => setTimeout(resolve, delay));

    return true;
  };
};
