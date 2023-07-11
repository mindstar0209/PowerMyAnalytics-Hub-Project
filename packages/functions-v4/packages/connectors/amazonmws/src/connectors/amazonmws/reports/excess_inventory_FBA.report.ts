import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {amazonMWSMarketplaces} from '../constants';
import {baseBuildData, fixDate} from './util';

export type AmazonMwsExcessInventoryFBAReportConfig = ReportDataConfig;

export class AmazonMwsExcessInventoryFBAReport extends BaseLifeTimeReports {
  type = 'excess_inventory_FBA';

  groupKeys = ['account_id', 'sku', 'marketplace_id'];
  maxReportDays = Infinity;
  joins = {inventory_FBA: {isUnique: true, keys: ['sku', 'marketplace_id']}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    baseBuildData(res, config, account);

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
  queries(account: AmazonMwsAccount) {
    const marketplaces = account.marketplaces || [];
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }
    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, 'excess_inventory_FBA'))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
