import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {fixKeysName} from '../../utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {AmazonMWSAccount, AmazonMWSOAuthProvider} from './amazonmws.oauth';

type AmazonMWSType =
  'fees'
  | 'orders'
  | 'estimated_fee_FBA'
  | 'returns'
  | 'returns_FBA'
  | 'feedback'
  | 'inventory_events_FBA'
  | 'inventory'
  | 'estimated_fee'
  | 'inventory_FBA'
  | 'age_FBA';
const amazonMWSTypes: AmazonMWSType[] = ['fees', 'orders', 'estimated_fee_FBA', 'returns', 'returns_FBA', 'feedback', 'inventory_events_FBA'];
const amazonMWSListingsTypes: AmazonMWSType[] = ['inventory', 'estimated_fee', 'inventory_FBA', 'age_FBA'];

interface AmazonMWSReportDataConfig extends ReportDataConfig {
  type: AmazonMWSType;
  marketplace_id?: string;
  page?: string;
}

export class AmazonMWSConnector extends DataConnector<AmazonMWSAccount, AmazonMWSOAuthProvider, AmazonMWSReportDataConfig> {
  asyncPollingWait = 45000; // Maximum request quota - 10 requests, Restore rate - One request every 45 seconds, Hourly request quota - 80 requests per hour

  lifetimeReporting: any = {
    inventory: ['date', ['seller_sku', 'marketplace_id']],
    estimated_fee: ['date', ['seller_sku', 'marketplace_id']],
    inventory_FBA: ['date', ['sku', 'marketplace_id']],
    estimated_fee_FBA: ['date', ['sku']],
    age_FBA: ['date', ['sku', 'marketplace_id']],
    inventory_events_FBA: ['date', ['sku', 'account_id']]
  };

  dateRangeSensitive = {
    fees: 180,
    returns: 60,
    orders: 30,
    inventory: null,
    estimated_fee: null,
    feedback: null,
    inventory_FBA: null,
    estimated_fee_FBA: null,
    age_FBA: null,
    inventory_events_FBA: Infinity // lifetime - don't split ever
  };
  dateRangeExclusive = new Set(['fees', 'orders', 'returns', 'returns_FBA', 'feedback']);

  tablesPriority = ['orders'];
  tablesJoin = {
    feedback: {
      orders: {
        keys: ['amazon_order_id']
      }
    },
    orders: {
      returns: {
        keys: ['amazon_order_id']
      },
      returns_FBA: {
        keys: ['amazon_order_id']
      },
      fees: {
        keys: ['amazon_order_id', 'sku'],
        filters: [['category', '=', 'ItemFees']]
      }
    },
    inventory: {
      estimated_fee: {
        keys: ['seller_sku', 'marketplace_id']
      }
    },
    inventory_FBA: {
      estimated_fee_FBA: {
        keys: ['sku']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1wa87ViTLkCgrJ-GPkvRCAYdCYqb-sB5NP9C5AulzyGhMgMJ-DKhEzoFA',
    deploymentId: 'AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX',
    templateId: '1Z-x6zo5Rh19ljA38DFnA--zdO1bsoXnS'
  };

  reportTypes: AmazonMWSType[] = amazonMWSTypes.concat(amazonMWSListingsTypes);

  constructor() {
    super('amazonmws', new AmazonMWSOAuthProvider());
  }

  async reportData(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const today = new Date();

    let req: DataResponse, res: any[] | any, report: any[], path: string, otherParams: any;
    switch (config.type) {
      case 'inventory':
        req = await this.provider.request('/v3/getReport', account.token, 'report', 'GET', {
          type: 'item'
        });
        res = (req.data as any).filter((item: any) => item['PARTNER ID']);

        report = res.map((item: any) => {
          const fixed = fixKeysName(item);

          fixed.date = today;
          fixed.OFFER_START_DATE = this.buildWalmartDay(fixed.OFFER_START_DATE);
          fixed.OFFER_END_DATE = this.buildWalmartDay(fixed.OFFER_END_DATE);
          fixed.ITEM_CREATION_DATE = this.buildWalmartDay(fixed.ITEM_CREATION_DATE);
          fixed.ITEM_LAST_UPDATED = this.buildWalmartDay(fixed.ITEM_LAST_UPDATED);

          return fixed;
        });

        return new DataResponse(report);
      case 'orders':
        path = config.page ? '/v3/orders' + config.page : '/v3/orders';
        otherParams = config.page ? {} : {
          createdStartDate: start,
          createdEndDate: end,
          limit: 200
        };
        req = await this.provider.request(path, account.token, 'orders', 'GET', otherParams);
        res = req.data as any;
        report = this.buildDataOrders(res);

        return new DataResponse(report, req.extras);
      case 'returns':
        path = config.page ? '/v3/returns' + config.page : '/v3/returns';
        otherParams = config.page ? {} : {
          returnCreationStartDate: start,
          returnCreationEndDate: end,
          limit: 200
        };
        req = await this.provider.request(path, account.token, 'returns', 'GET', otherParams);
        res = req.data as any;
        report = this.buildDataReturns(res);

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: AmazonMWSAccount): Promise<Dictionary<any[]>> {
    const marketplaces = account.marketplaces || [];

    const configs = [{account_id: account.id}];

    const tasks: Dictionary<Omit<AmazonMWSReportDataConfig, keyof ReportDataConfig>[]> = {};
    amazonMWSTypes.forEach(t => tasks[t] = configs);
    amazonMWSListingsTypes.forEach(t => tasks[t] = marketplaces.map(c => ({
      account_id: account.id,
      marketplace_id: c
    }))); // single marketplace per request

    return tasks;
  }
}
