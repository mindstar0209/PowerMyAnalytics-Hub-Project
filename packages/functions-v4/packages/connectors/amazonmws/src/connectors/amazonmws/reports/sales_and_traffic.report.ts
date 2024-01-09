import {AmazonMWSBaseSalesAndTraffic} from './_baseSalesAndTrafficReport';

export class AmazonMWSSalesAndTraffic extends AmazonMWSBaseSalesAndTraffic {
  type = 'sales_and_traffic';

  parent = new AmazonMWSBaseSalesAndTraffic();
}
