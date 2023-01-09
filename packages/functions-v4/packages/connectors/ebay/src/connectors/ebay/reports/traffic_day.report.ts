import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {EbayAccount} from '../../../ebay.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {EbayTrafficListingReportConfig} from './traffic_listing.report';

export type EbayTrafficDayReportConfig = ReportDataConfig;

export class EbayTrafficDayReport extends ConnectorReport<EbayAccount, EbayTrafficDayReportConfig> {
  type = 'traffic_day';

  async report(account: EbayAccount, dateRange: DateRange, config: EbayTrafficListingReportConfig) {
    /** Traffic day report will shutdown until eBay will provide the new API (https://github.com/AmitMY/pma-auth/issues/1102#issuecomment-655310314)
     *  For now this report will return an empty array and the fields will hidden **/
    return new DataResponse([]);
  }

  queries(account: EbayAccount) {
    return [{ebayId: account.id}];
  }
}
