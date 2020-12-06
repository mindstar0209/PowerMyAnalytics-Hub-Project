import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {WooCommerceAccount, WooCommerceOAuthProvider} from './woocommerce.oauth';
import {pick} from 'lodash';

type WooCommerceType = 'orders' | 'line_items' | 'inventory' | 'inventory_variations';

export interface WooCommerceReportDataConfig extends ReportDataConfig {
  type: WooCommerceType;
  page?: number;
}

export class WooCommerceConnector extends DataConnector<WooCommerceAccount, WooCommerceOAuthProvider> {
  mainKey = 'siteId';

  firstCronDays = 90;

  lifetimeReporting: any = { // TODO
    inventory: ['date', ['ItemID']],
    inventory_variations: ['date', ['ItemID', 'variation']],
  };

  tablesJoin = { // TODO
    item_variations: {
      items: {
        keys: ['ItemID']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1CCxHmpX0ZkwIbfQMuv13g-LIotDtwIt6kcTR-f48t6XCHLrObxGtZYE0',  // TODO
    deploymentId: 'AKfycbzKSXD-PGJJYLK0TntMgMKYPdqSeyluF9xVcMWsNMRaNsRi-iXTpWJR', // TODO
    templateId: '35b1764b-0e4b-4b78-b669-a4398f0dd9b1'  // TODO
  };

  reportTypes: WooCommerceType[] = ['orders', 'line_items', 'inventory', 'inventory_variations'];

  constructor() {
    super('woocommerce', new WooCommerceOAuthProvider());
  }

  async reportData(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceReportDataConfig): Promise<AsyncDataResponse> {

    let req: DataResponse, res: any, report: any[];

    switch (config.type) {
      // TODO pagination
      case 'inventory':
        req = await this.provider.request('products', account.token, {
          per_page: 100,
          page: config.page || 1
        });
        res = req.data;

        report = res.map((datum: any) => {
          const productData: any = pick(datum, [
            'id', 'name', 'slug', 'permalink',
            'date_created', 'date_modified', 'type', 'status',
            'description', 'sku', 'price', 'regular_price', 'sale_price', 'total_sales', 'stock_quantity', 'stock_status',
            'images'
          ]);

          productData.product_id = productData.id;
          productData.product_name = productData.name;
          delete productData.id;
          delete productData.name;

          if(productData.images.length > 0){
            productData.image = productData.images[0].src;
          }
          delete productData.images;

          return productData;
        });

        console.log('snirya', res);
        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
