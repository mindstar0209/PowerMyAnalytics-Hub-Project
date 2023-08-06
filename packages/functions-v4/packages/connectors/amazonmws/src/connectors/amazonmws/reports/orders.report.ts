import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {amazonMWSMarketplaces} from '../constants';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {baseBuildData} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {orderStatusReportFilters} from '../config/amazonmws.config';

export class AmazonMwsOrdersReport extends BaseReports {
  type = 'orders';

  maxReportDays = 30;

  isBackfill = true;

  joins = {
    returns: {keys: ['amazon_order_id']},
    returns_FBA: {keys: ['amazon_order_id', 'sku']},
    fees: {keys: ['amazon_order_id', 'sku'], filters: [['category', '=', 'ItemFees']]},
  };

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.purchase_date;
      delete fixed.purchase_date;

      return fixed;
    });

    // get parent asin
    const channelToAsins: Dictionary<Set<string>> = {};
    res.forEach((datum: any) => {
      // collect child asins by sales channel
      const salesChannel = datum.sales_channel;
      if (channelToAsins[salesChannel]) {
        channelToAsins[salesChannel].add(datum.asin);
      } else {
        channelToAsins[salesChannel] = new Set([datum.asin]);
      }
    });

    const marketplacesToAsins: Dictionary<Set<string>> = {};
    Object.keys(channelToAsins).forEach(channel => {
      // resolve channel to marketplace, query only the ones that we familiar with
      const marketplace = Object.values(amazonMWSMarketplaces).find(m => m.sales_channel === channel);
      if (marketplace && marketplace.sales_channel) {
        marketplacesToAsins[marketplace.id] = channelToAsins[channel];
      }
    });

    const asinsCount = Object.values(marketplacesToAsins)
      .map(s => s.size)
      .reduce((a, b) => a + b, 0);
    if (asinsCount > 100) {
      // only reports with this amount of asins will get the parent asin data, for now (2020-07-08) - throttling limit
      return res;
    }

    const childToParentAsin = await this.getChild(marketplacesToAsins, account);

    // update order parent asin
    res.forEach((datum: any) => {
      datum.parent_asin = childToParentAsin[datum.asin] || null;
    });

    return res;
  }

  getChild(marketplacesToAsins: any, account: AmazonMwsAccount) {
    const client = AmazonMwsAuth.getClient(account);
    return client.childToParentAsin(marketplacesToAsins);
  }

  filters(config: AmazonMwsReportConfig): ReportFilter | undefined {
    return orderStatusReportFilters(config.status!);
  }
}
