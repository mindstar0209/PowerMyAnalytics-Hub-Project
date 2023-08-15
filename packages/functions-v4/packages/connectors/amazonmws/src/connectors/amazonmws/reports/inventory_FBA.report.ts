import {AmazonMWSAccount} from '../../../amazonmws.account';
import {BaseDataInvariantReports} from './_baseDateInvariantReports';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {amazonMWSMarketplaces} from '../constants';
import {currentDateTime, marketplace} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AmazonMwsInventoryFBAReport extends BaseDataInvariantReports {
  type = 'inventory_FBA';
  reportType = 'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA';

  maxReportDays = Infinity;
  joins = {estimated_fee_FBA: {keys: ['sku'], onlyLastRow: true}};

  buildDataReport(res: DataResponse, config: any, account: AmazonMWSAccount) {
    const today = currentDateTime();

    const marketplaceName = marketplace(config.marketplace_id);

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;
      fixed.marketplace_name = marketplaceName;

      return fixed;
    });
  }

  queries(account: AmazonMWSAccount) {
    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
    if (!isFBA) {
      return [];
    }

    const marketplaces = account.marketplaces || [];

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    return marketplaces
      .filter(m => isSupported(m, 'inventory_FBA'))
      .map(c => ({
        ['account_id']: account.id,
        marketplace_id: c,
      })); // single marketplace per request
  }
}
