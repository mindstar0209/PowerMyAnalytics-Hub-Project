import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {baseBuildData, fixDate, validateReportType} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsEstimatedFeeFBAReport extends BaseLifeTimeReports {
  type = 'estimated_fee_FBA';

  groupKeys = ['account_id', 'sku'];
  maxReportDays = Infinity;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    validateReportType(config);

    const client = AmazonMwsAuth.getClient(account);
    return await client.listingsReports(this.type, dateRange);
  }

  buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    const today = fixDate();

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;

      Object.keys(fixed).forEach(key => {
        fixed[key] = fixed[key] === '--' ? null : fixed[key];
      });

      return fixed;
    });
  }

  reportQueries(account: AmazonMwsAccount): Dictionary[] {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return [{['account_id']: account.id}];
  }
}
