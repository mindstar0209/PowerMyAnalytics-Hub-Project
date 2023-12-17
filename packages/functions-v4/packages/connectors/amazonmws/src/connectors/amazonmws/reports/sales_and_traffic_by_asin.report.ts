import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSSalesAndTrafficBase} from './_base_sales_and_traffic';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';

export class AmazonMWSSalesAndTrafficByAsin extends AmazonMWSSalesAndTrafficBase {
  type = 'sales_and_traffic_by_asin';

  isLive = true;
  parent = new AmazonMWSSalesAndTrafficBase();
  joins = {
    orders: {keys: ['asin']},
  };

  queries(account: AmazonMWSAccount) {
    return [];
  }

  reportQueries(account: AmazonMWSAccount): Dictionary[] {
    return super.queries(account);
  }
}
