import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReportConfig, BaseReports} from './_baseReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {baseBuildData} from './util';

export class AmazonMwsReimbReport extends BaseReports {
  type = 'reimb';

  maxReportDays = 60;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  async buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    baseBuildData(res, config, account);

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.approval_date;

      return fixed;
    });
  }
}
