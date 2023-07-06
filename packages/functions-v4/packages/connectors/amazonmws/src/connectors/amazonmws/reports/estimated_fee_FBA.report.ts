import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class AmazonMwsEstimatedFeeFBAReport extends BaseLifeTimeReports {
  type = 'estimated_fee_FBA';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['account_id', 'sku'];

  maxReportDays = Infinity;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    super.buildDataReport(res, config, account);
    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;

      Object.keys(fixed).forEach(key => {
        fixed[key] = fixed[key] === '--' ? null : fixed[key];
      });

      return fixed;
    });
  }

  queries(account: AmazonMwsAccount): Dictionary[] {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return [{['account_id']: account.id}];
  }
}
