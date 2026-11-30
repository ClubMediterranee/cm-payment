import { Property, Required } from '@tsed/schema';

export class CapsErrorModel {
  @Required()
  code!: string;

  @Required()
  status!: number;

  @Property()
  message?: string;
}
