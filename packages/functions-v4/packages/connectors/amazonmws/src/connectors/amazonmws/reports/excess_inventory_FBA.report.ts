import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeReportConfig, BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {amazonMWSFieldsLegacyToAPI, amazonMWSMarketplaces} from '../constants';
import {baseBuildData} from './util';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';

export type AmazonMwsExcessInventoryFBAReportConfig = ReportDataConfig;

export class AmazonMwsExcessInventoryFBAReport extends BaseLifeTimeReports {
  type = 'excess_inventory_FBA';
  reportType = 'GET_FBA_INVENTORY_PLANNING_DATA'; // retrieve the newest snapshot date, this report is now combine the age_FBA and excess_inventory_FBA reports #3239

  groupKeys = ['account_id', 'sku', 'marketplace_id'];
  maxReportDays = Infinity;
  joins = {inventory_FBA: {isUnique: true, keys: ['sku', 'marketplace_id']}};

  fieldsMapper = new FieldsMapper(amazonMWSFieldsLegacyToAPI);

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsEstimatedFeeReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: any, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    return this.fieldsMapper.buildData(res).map((datum: any) => {
      const fixed = fixKeysName(datum, true);

      fixed.date = fixed.snapshot_date;
      fixed.marketplace_name = marketplaceName;

      fixed.inventory_age = JSON.stringify({
        '0 to 90 days': fixed.inv_age_0_to_90_days || 0,
        '91 to 180 days': fixed.inv_age_91_to_180_days || 0,
        '181 to 270 days': fixed.inv_age_181_to_270_days || 0,
        '271 to 365 days': fixed.inv_age_271_to_365_days || 0,
        '365 plus days': fixed.inv_age_365_plus_days || 0,
      });

      fixed.units_shipped = JSON.stringify({
        'last 7 days': fixed.units_shipped_last_7_days || 0,
        'last 30 days': fixed.units_shipped_last_30_days || 0,
        'last 60 days': fixed.units_shipped_last_60_days || 0,
        'last 90 days': fixed.units_shipped_last_90_days || 0,
      });

      return fixed;
    }) as any;
  }

  reportQueries(account: AmazonMwsAccount) {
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
