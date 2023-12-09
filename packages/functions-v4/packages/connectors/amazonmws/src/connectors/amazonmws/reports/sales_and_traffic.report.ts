import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {queriesByMarketplace} from './util';
import {BaseAmazonMWSSalesAndTraffic} from './base_sales_and_traffic';

export class AmazonMWSSalesAndTraffic extends BaseAmazonMWSSalesAndTraffic {
  buildData(res: DataResponse): DataResponse {
    const data = res.data.salesAndTrafficByDate ?? [];
    const report = data.map((item: any) => {
      const {date, salesByDate, trafficByDate} = item;
      return {
        date,
        sales: salesByDate,
        traffic: trafficByDate,
      };
    });
    return new DataResponse(report);
  }

  queries(account: AmazonMWSAccount) {
    return queriesByMarketplace(account, 'sales_and_traffic');
  }
}
