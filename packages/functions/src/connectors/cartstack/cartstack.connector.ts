import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO, yearTime} from '../../../../shared/utils/date/date';
import {DataResponse} from '../base/data-response/data-response';
import {CartStackAccount, CartStackOAuthProvider} from './cartstack.oauth';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {fixKeysName} from '../../../../shared/utils/fix-keys-name/fix-keys-name';

type CartStackType = 'sites' | 'orders';

interface CartStackReportDataConfig extends ReportDataConfig {
  type: CartStackType;
}

export class CartStackConnector extends MigratedDataConnector<
  CartStackAccount,
  CartStackOAuthProvider,
  CartStackReportDataConfig
> {
  mainKey = 'site_id';
  dateRangeSensitive = {
    sites: 365,
    orders: 365,
  };
  firstCronDays = 365;

  dataStudioConfig = {
    appsScriptId: '17aZbo-8iwOWfFuiANKM7tHsdM7Ss-tkLrEv5F-r3MUjMzjEqk48pc-T0',
    deploymentId: 'AKfycbwR8jy5ilri4LENMrSIXPfc6rN7UNs4KXU4NfkAQISnY0XyAhFa3-CAFVz7GtOwOvg',
    templateId: '44130281-be1f-4b8b-b3e7-6fd148910d61',
  };

  reportTypes: CartStackType[] = ['sites', 'orders'];

  constructor() {
    super('cartstack', new CartStackOAuthProvider());
    this.init();
  }

  buildData(res: any): any[] {
    const siteURL = res.site.URL;

    return res.dashboard.daily.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.Date;
      delete fixed.Date;

      fixed.Arrived_Count = fixed.Email_Sent - fixed.Bounce_Count;
      fixed.site_url = siteURL;

      return fixed;
    });
  }

  async reportData(
    account: CartStackAccount,
    dateRange: DateRange,
    config: CartStackReportDataConfig
  ): Promise<DataResponse> {
    let req, res;

    let multiplier: number;
    switch (config.type) {
      case 'sites':
        multiplier = 2; // can fetch 2 years back (365 * 2) in chunks of 365
        break;
      case 'orders':
        multiplier = 1; // can fetch 1 years back (365 days) in chunks of 365
        break;
      default:
        throw new Error('Must supply type');
    }

    const earliest = new Date(Date.now() - multiplier * yearTime);
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    if (dateRange.start > dateRange.end) {
      return new DataResponse([]);
    }
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'sites':
        req = await this.provider.request('cartstack_api_dashboardstats.php', account.token, {
          startdate: start,
          enddate: end,
          returntype: 'day',
        });
        res = this.buildData(req.data);

        return new DataResponse(res);
      case 'orders':
        req = await this.provider.request('cartstack_api_recoveries.php', account.token, {
          startdate: start,
          enddate: end,
        });
        res = req.data;

        const report = res.recoveries.map((datum: any) => {
          return {
            email_address: datum['Email Address'],
            date: datum['Recovery Date'],
            order_amount: datum['Order Amount'],
          };
        });

        // generate null rows for dates that not in the report
        const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
        const reportDates = new Set(report.map((datum: any) => datum.date.substr(0, 10)));

        dates.forEach((date: any) => {
          if (!reportDates.has(date)) {
            report.push({date});
          }
        });

        return new DataResponse(report);
    }
  }
}
