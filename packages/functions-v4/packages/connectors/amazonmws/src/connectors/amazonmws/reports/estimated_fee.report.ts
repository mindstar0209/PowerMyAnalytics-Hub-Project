import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {amazonMWSMarketplaces} from '../constants';
import {baseBuildData, fixDate} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsEstimatedFeeReport extends BaseLifeTimeReports {
  type = 'estimated_fee';
  reportType = 'GET_REFERRAL_FEE_PREVIEW_REPORT';

  groupKeys = ['account_id', 'seller_sku', 'marketplace_id'];
  maxReportDays = Infinity;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);
    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    const today = fixDate();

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

  reportQueries(account: AmazonMwsAccount) {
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
