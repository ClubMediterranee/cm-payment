import { RETRY_DEFAULTS } from './constants.js';
import { startMaxWait, type MaxWaitOptions } from './maxWait.js';

type PollOptions<T> = MaxWaitOptions & {
  attempts?: number;
  delay?: number;
  continue: (result: T) => boolean;
};

export const poll = async <T>(fn: () => Promise<T>, options: PollOptions<T>): Promise<T> => {
  const {
    attempts = RETRY_DEFAULTS.attempts,
    delay = RETRY_DEFAULTS.delay,
    continue: shouldContinue,
  } = options;
  const wait = startMaxWait(delay, options);

  let result = await fn();

  for (let i = 1; i < attempts && shouldContinue(result); i++) {
    if (!(await wait(i))) break;

    result = await fn();
  }

  return result;
};
