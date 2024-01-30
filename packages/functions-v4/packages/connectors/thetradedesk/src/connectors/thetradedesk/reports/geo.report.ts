import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskBaseReportConfig} from './_baseReport';

export class TheTradeDeskGeoReport extends TheTradeDeskBaseReport {
  type = 'geo';
  path = 'geosegment/query/advertiser';

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskBaseReportConfig) {
    return await super.report(account, dateRange, config);
  }
}
