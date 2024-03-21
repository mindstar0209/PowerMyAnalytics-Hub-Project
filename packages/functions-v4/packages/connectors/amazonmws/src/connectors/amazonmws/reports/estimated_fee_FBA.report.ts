import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSByMarketplaceReportConfig, currentDateTime, isAccountReportsFBA} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {BaseLifeTimeReports} from './_amazonMWSBaseLifeTimeReports';

export class AmazonMWSEstimatedFeeFBAReport extends BaseLifeTimeReports {
  type = 'estimated_fee_FBA';
  reportType = 'GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA';

  groupKeys = ['account_id', 'sku'];

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    return await client.spReport(this.reportType, dateRange);
  }

  buildData(res: DataResponse, config: any, account: AmazonMWSAccount) {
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
    const isFBA = isAccountReportsFBA(account);
    if (!isFBA) {
      return [];
    }

    return [{['account_id']: account.id}];
  }
}
