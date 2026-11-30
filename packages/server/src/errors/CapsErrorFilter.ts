import { Exception } from '@tsed/exceptions';
import { Catch, type ExceptionFilterMethods } from '@tsed/platform-exceptions';
import type { PlatformContext } from '@tsed/platform-http';

import { toCapsError } from './toCapsError.js';

@Catch(Exception, Error)
export class CapsErrorFilter implements ExceptionFilterMethods<Error> {
  catch(error: Error, ctx: PlatformContext) {
    const { status, body, message } =
      error instanceof Exception ? error : { status: 500, body: undefined, message: undefined };

    ctx.response
      .status(status)
      .contentType('application/json')
      .body(toCapsError(status, body, message));
  }
}
