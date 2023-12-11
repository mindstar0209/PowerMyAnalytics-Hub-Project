import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {queriesByMarketplace} from './util';
import {BaseAmazonMWSSalesAndTraffic} from './base_sales_and_traffic';

export class AmazonMWSSalesAndTrafficByAsin extends BaseAmazonMWSSalesAndTraffic {
  joins = {
    orders: {keys: ['asin']},
  };

  buildData(res: DataResponse): DataResponse {
    const data = res.data.salesAndTrafficByAsin ?? [];
    const report = data.map((item: any) => {
      const {parentAsin, childAsin, salesByAsin, trafficByAsin} = item;
      const asin = childAsin;
      delete salesByAsin.orderedProductSales;
      return {
        parentAsin,
        asin,
        salesByAsin,
        trafficByAsin,
      };
    });
    return new DataResponse(report);
  }

  queries(account: AmazonMWSAccount) {
    return queriesByMarketplace(account, 'sales_and_traffic');
  }
}
