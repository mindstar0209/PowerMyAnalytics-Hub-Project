import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {EbayAccount} from '../../../ebay.account';
import {EbayItemsAndVariationReport} from './items_and_variations';

export type EbayItemVariationsReportConfig = ReportDataConfig;

export class EbayItemVariationsReport extends EbayItemsAndVariationReport {
  type = 'item_variations';
  isCache = true;
  groupKeys = ['ItemID', 'variation'];
  parent = new EbayItemsAndVariationReport();
  joins = {items: {isUnique: true, keys: ['ItemID']}};

  async report(account: EbayAccount, dateRange: DateRange, config: EbayItemVariationsReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.item_variations, report.extras);
  }

  queries(account: EbayAccount) {
    return [];
  }

  reportQueries(account: EbayAccount) {
    return super.queries(account);
  }
}
