import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSMarketplaceReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {currentDateTime} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsEstimatedFeeFBAReport extends BaseLifeTimeReports {
  type = 'estimated_fee_FBA';
  reportType = 'GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA';

  groupKeys = ['account_id', 'sku'];
  maxReportDays = Infinity;

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    return await client.reports(config.type, dateRange);
  }

  buildDataReport(res: DataResponse, config: any, account: AmazonMWSAccount) {
    const today = currentDateTime();

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;

      Object.keys(fixed).forEach(key => {
        fixed[key] = fixed[key] === '--' ? null : fixed[key];
      });

      return fixed;
    });
  }

  queries(account: AmazonMWSAccount): Dictionary[] {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    return [{['account_id']: account.id}];
  }
}
