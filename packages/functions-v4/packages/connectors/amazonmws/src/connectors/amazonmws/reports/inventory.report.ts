import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {BaseListingReports} from './_baseListingReports';
import {amazonMWSInventoryDictionary, amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import * as httpErrors from 'http-errors';

export type AmazonMwsInventoryReportConfig = ReportDataConfig;

export class AmazonMwsInventoryReport extends BaseListingReports {
  type = 'inventory';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  maxReportDays = Infinity;

  joins = {estimated_fee: {keys: ['seller_sku', 'marketplace_id'], onlyLastRow: true}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsInventoryReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(report: any, config: any, account: AmazonMwsAccount) {
    super.buildDataReport(report, config, account);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    // Translate columns names: Spanish | German | French | Italian
    if (report[0]['ASIN 1'] || !report[0]['price']) {
      report = report.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          // eslint-disable-next-line no-control-regex
          // TODO check and update dictionary for other languages with non non ascii characters
          // const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
          translated[amazonMWSInventoryDictionary[key] || key] = datum[key]; // translate key name if needed
        });

        // fix open_date
        if (translated.open_date && translated.open_date.indexOf('/') > 0) {
          const date = translated.open_date.substring(0, 10).split('/');
          translated.open_date = amazonMWSMarketplaces[account.marketplace].format
            .replace('XX', date[2].substring(0, 2)) // split and take Year first 2 digits
            .replace('YY', date[2].substring(2, 2)) // ... last 2 digits
            .replace('MM', date[0])
            .replace('DD', date[1]);
        }
        return translated;
      });
    }

    return report.map((datum: any) => {
      const fixed = fixKeysName(datum);

      if (isNaN(fixed.quantity) || (fixed.pending_quantity && isNaN(fixed.pending_quantity))) {
        throw new httpErrors.BadRequest('quantity should be a number');
      }

      fixed.date = today;
      fixed.marketplace_name = marketplaceName;
      fixed.asin = fixed.asin1;
      fixed.inventory_quantity = Number(fixed.quantity);
      delete fixed.asin1;
      delete fixed.quantity;

      return fixed;
    });
  }

  queries(account: AmazonMwsAccount) {
    return [];
  }
}
