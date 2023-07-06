import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {amazonMWSMarketplaces} from '../constants';

export class AmazonMwsEstimatedFeeReport extends BaseLifeTimeReports {
  type = 'estimated_fee';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['account_id', 'seller_sku', 'marketplace_id'];

  maxReportDays = Infinity;

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    super.buildDataReport(res, config, account);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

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

  queries(account: AmazonMwsAccount) {
    const marketplaces = account.marketplaces || [];

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, this.type))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
