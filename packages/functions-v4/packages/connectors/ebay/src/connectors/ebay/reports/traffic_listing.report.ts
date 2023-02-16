import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';

export type EbayTrafficListingReportConfig = ReportDataConfig;

export class EbayTrafficListingReport extends ConnectorReport<EbayAccount, EbayTrafficListingReportConfig> {
  type = 'traffic_listing';

  async report(account: EbayAccount, dateRange: DateRange, config: EbayTrafficListingReportConfig) {
    /** Traffic listing report will shutdown until eBay will provide the new API (https://github.com/AmitMY/pma-auth/issues/1102#issuecomment-655310314)
     *  For now this report will return an empty array and the fields will hidden **/
    return new DataResponse([]);
  }

  queries(account: EbayAccount) {
    return [{ebayId: account.id}];
  }
}
