import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {BaseLifeTimeReports} from './_baseLifeTimeReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {amazonMWSMarketplaces} from '../constants';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {marketplace} from './util';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

// Preserve legacy fields names -> API new names (GET_FBA_INVENTORY_PLANNING_DATA replace both age report and excess inventory report)
const amazonMWSFieldsLegacyToAPI: Dictionary<string> = {
  total_quantity_sellable: 'available',
  qty_with_removals_in_progress: 'pending-removal-quantity',
  units_shipped_last_7_days: 'units-shipped-t7',
  units_shipped_last_30_days: 'units-shipped-t30',
  units_shipped_last_60_days: 'units-shipped-t60',
  units_shipped_last_90_days: 'units-shipped-t90',
  lowest_price_includes_shipping: 'lowest-price-new-plus-shipping',
  estimated_excess: 'estimated-excess-quantity',
  buybox_price: 'featuredoffer-price',
};

export type AmazonMwsExcessInventoryFBAReportConfig = ReportDataConfig;

export class AmazonMwsExcessInventoryFBAReport extends BaseLifeTimeReports {
  type = 'excess_inventory_FBA';

  groupKeys = ['account_id', 'sku', 'marketplace_id'];
  maxReportDays = Infinity;
  joins = {inventory_FBA: {isUnique: true, keys: ['sku', 'marketplace_id']}};

  fieldsMapper = new FieldsMapper(amazonMWSFieldsLegacyToAPI);

  buildDataReport(res: any, config: any, account: AmazonMWSAccount) {
    const marketplaceName = marketplace(config.marketplace_id);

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

  queries(account: AmazonMWSAccount) {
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
