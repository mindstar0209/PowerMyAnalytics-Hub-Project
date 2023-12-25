import {AmazonMWSAccount} from '../../../amazonmws.account';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {AmazonMWSBaseSalesAndTraffic} from './_baseSalesAndTrafficReport';

export class AmazonMWSSalesAndTrafficByAsin extends AmazonMWSBaseSalesAndTraffic {
  type = 'sales_and_traffic_by_asin';

  isLive = true;
  parent = new AmazonMWSBaseSalesAndTraffic();
  joins = {
    orders: {keys: ['asin', 'account_id']},
  };

  queries(account: AmazonMWSAccount) {
    return [];
  }

  reportQueries(account: AmazonMWSAccount): Dictionary[] {
    return super.queries(account);
  }
}
