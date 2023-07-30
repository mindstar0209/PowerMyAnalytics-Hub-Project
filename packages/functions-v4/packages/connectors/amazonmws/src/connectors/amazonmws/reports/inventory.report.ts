import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsDateInvariantReportConfig, BaseDataInvariantReports} from './_baseDateInvariantReports';
import {amazonMWSInventoryDictionary, amazonMWSMarketplaces} from '../constants';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import * as httpErrors from 'http-errors';
import {baseBuildData, fixDate} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsInventoryReport extends BaseDataInvariantReports {
  type = 'inventory';

  maxReportDays = Infinity;
  isBackfill = false;
  joins = {estimated_fee: {keys: ['seller_sku', 'marketplace_id'], onlyLastRow: true}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsDateInvariantReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildDataReport(res: DataResponse, config: any, account: AmazonMwsAccount) {
    baseBuildData(res);

    const firstRow = res.at(0);
    const today = fixDate();

    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;
    // Translate columns names: Spanish | German | French | Italian
    if (firstRow['ASIN 1'] || !firstRow['price']) {
      res.map((datum: any) => {
        const translated: any = {};
        Object.keys(datum).forEach(key => {
          // eslint-disable-next-line no-control-regex
          // TODO check and update dictionary for other languages with non non ascii characters
          // const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
          translated[amazonMWSInventoryDictionary[key] || key] = datum[key]; // translate key name if needed
        });

        // fix open_date
        if (translated.open_date && translated.open_date.includes('/')) {
          const date = translated.open_date.substring(0, 10).split('/');
          translated.open_date = amazonMWSMarketplaces[account.marketplace].format
            .replace('XX', date[2].substring(0, 2)) // split and take Year first 2 digits
            .replace('YY', date[2].substring(2, 4)) // ... last 2 digits
            .replace('MM', date[0])
            .replace('DD', date[1]);
        }
        return translated;
      });
    }

    return res.map((datum: any) => {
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

  reportQueries(account: AmazonMwsAccount) {
    const marketplaces = account.marketplaces || [];

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, 'inventory'))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
