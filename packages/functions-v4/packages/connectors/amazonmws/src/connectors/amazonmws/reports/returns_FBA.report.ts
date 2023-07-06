import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';

export class AmazonMwsReturnsFBAReport extends BaseReports {
  type = 'returns_FBA';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  isDateRangeExclusive = true;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }
  async buildDataReport(report: any, config: any, account: AmazonMwsAccount) {
    super.buildDataReport(report, config, account);
    return report.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.amazon_order_id = fixed.order_id;
      fixed.date = fixed.return_date;
      fixed.quantity_returned_FBA = fixed.quantity;
      delete fixed.order_id;
      delete fixed.return_date;
      delete fixed.quantity;

      fixed.reason = fixed.reason.split('_').join(' ').toLowerCase();

      return fixed;
    });
  }
  queries(account: AmazonMwsAccount) {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return super.queries(account);
  }
}
