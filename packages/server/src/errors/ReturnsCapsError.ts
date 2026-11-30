import { useDecorators } from '@tsed/core';
import { Returns } from '@tsed/schema';

import { CapsErrorModel } from './CapsErrorModel.js';

export const ReturnsCapsError = () =>
  useDecorators(Returns(400, CapsErrorModel), Returns(500, CapsErrorModel));
