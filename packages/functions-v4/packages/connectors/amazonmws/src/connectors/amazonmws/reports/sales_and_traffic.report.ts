import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {BaseReports} from './_baseReports';

export class AmazonMWSSalesAndReport extends BaseReports {
  type = 'sales_and_report';
  reportType = 'GET_SALES_AND_TRAFFIC_REPORT';

  isLive = false;
  dataAvailabilityDescription = 'This report supports Granularity for DAY.';
  dataAvailabilityDays = {start: 0, end: 729};
  maxReportDays = 729;
  isDateRangeExclusive = true;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);

    const res: DataResponse = await client.spByMarketplaceTrafficReport(
      this.reportType,
      config.marketplace_id,
      dateRange
    );
    return this.buildData(res);
  }

  buildData(res: DataResponse): DataResponse {
    return res.map(item => {
      const {salesByDate, trafficByDate} = item;
      return {
        sales: salesByDate,
        traffic: trafficByDate,
      };
    });
  }

  queries(account: AmazonMWSAccount) {
    const marketplaces = account.marketplaces || [];

    return marketplaces.map(c => ({
      ['account_id']: account.id,
      marketplace_id: c,
    }));
  }
}
