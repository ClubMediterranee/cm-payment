import { Required } from '@tsed/schema';

export class CapsErrorModel {
  @Required()
  code!: string;

  @Required()
  message!: string;
}
