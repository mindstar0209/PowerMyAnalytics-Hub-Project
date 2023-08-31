import {AmazonMWSAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {BaseLifeTimeReports} from './_baseLifeTimeReports';
import {amazonMWSMarketplaces} from '../constants';
import {verifyReportStructure, currentDateTime, queriesByMarketplace} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMWSEstimatedFeeReport extends BaseLifeTimeReports {
  type = 'estimated_fee';
  reportType = 'GET_REFERRAL_FEE_PREVIEW_REPORT';

  groupKeys = ['account_id', 'seller_sku', 'marketplace_id'];

  buildDataReport(res: DataResponse, config: any, account: AmazonMWSAccount) {
    verifyReportStructure(res, ['price']);
    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    const today = currentDateTime();

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;
      fixed.marketplace_name = marketplaceName;

      Object.keys(fixed).forEach(key => {
        fixed[key] = fixed[key] === '--' ? null : fixed[key];
      });
      return fixed;
    });
  }

  queries(account: AmazonMWSAccount) {
    return queriesByMarketplace(account, 'estimated_fee');
  }
}
