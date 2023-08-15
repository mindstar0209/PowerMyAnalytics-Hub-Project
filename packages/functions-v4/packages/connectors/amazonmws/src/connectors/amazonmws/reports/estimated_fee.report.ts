import {AmazonMWSAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {BaseLifeTimeReports} from './_baseLifeTimeReports';
import {amazonMWSMarketplaces} from '../constants';
import {baseBuildData, currentDateTime, marketplace} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsEstimatedFeeReport extends BaseLifeTimeReports {
  type = 'estimated_fee';

  groupKeys = ['account_id', 'seller_sku', 'marketplace_id'];
  maxReportDays = Infinity;

  buildDataReport(res: DataResponse, config: any, account: AmazonMWSAccount) {
    baseBuildData(res, ['price']);
    const marketplaceName = marketplace(config.marketplace_id);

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
    const marketplaces = account.marketplaces || [];

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, 'estimated_fee'))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
