import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';

export type AmazonMwsReimbReportConfig = ReportDataConfig;

export class AmazonMwsReimbReport extends BaseReports {
  type = 'reimb';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = 60;

  isDateRangeExclusive = true;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReimbReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(report: any, config: any, account: AmazonMwsAccount) {
    super.buildDataReport(report, config, account);
    return report.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.approval_date;

      return fixed;
    });
  }
}
