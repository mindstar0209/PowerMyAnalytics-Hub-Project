import {AmazonMWSSalesAndTrafficBase} from './_base_sales_and_traffic';

export class AmazonMWSSalesAndTraffic extends AmazonMWSSalesAndTrafficBase {
  type = 'sales_and_traffic';

  parent = new AmazonMWSSalesAndTrafficBase();
}
