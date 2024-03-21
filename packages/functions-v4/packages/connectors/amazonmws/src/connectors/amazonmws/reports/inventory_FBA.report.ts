import {AmazonMWSAccount} from '../../../amazonmws.account';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {amazonMWSMarketplaces} from '../constants';
import {isAccountReportsFBA, currentDateTime, queriesByMarketplace} from './util';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {BaseDataInvariantReports} from './_amazonMWSBaseDateInvariantReports';

export class AmazonMWSInventoryFBAReport extends BaseDataInvariantReports {
  type = 'inventory_FBA';
  reportType = 'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA';

  maxReportDays = Infinity;
  joins = {estimated_fee_FBA: {keys: ['sku'], onlyLastRow: true}};

  buildData(res: DataResponse, config: any, account: AmazonMWSAccount) {
    const today = currentDateTime();

    const marketplaceName = amazonMWSMarketplaces[config.marketplace_id].name;

    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = today;
      fixed.marketplace_name = marketplaceName;

      return fixed;
    });
  }

  queries(account: AmazonMWSAccount) {
    const isFBA = isAccountReportsFBA(account);
    if (!isFBA) {
      return [];
    }

    return queriesByMarketplace(account, 'inventory_FBA');
  }
}
