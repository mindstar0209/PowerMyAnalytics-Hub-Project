import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {EbayAccount} from '../../../ebay.account';
import {EbayItemVariationsReportConfig} from './item_variations.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {EbayItemsAndVariationReport} from './items_and_variations';

export type EbayItemsReportConfig = ReportDataConfig;

export class EbayItemsReport extends EbayItemsAndVariationReport {
  type = 'items';
  isCache = true;
  parent = new EbayItemsAndVariationReport();

  async report(account: EbayAccount, dateRange: DateRange, config: EbayItemVariationsReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.items, report.extras);
  }

  queries(account: EbayAccount) {
    return [];
  }

  reportQueries(account: EbayAccount) {
    return super.queries(account);
  }
}
