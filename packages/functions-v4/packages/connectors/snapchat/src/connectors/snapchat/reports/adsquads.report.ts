import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAdAccount} from './util';
import {SnapchatDimensionsReportDataConfig} from '../constants';
import {SnapchatBaseDimensionsReport} from './_base.dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class SnapchatAdsquadsReport extends SnapchatBaseDimensionsReport {
  type = 'adsquads';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatDimensionsReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-ad-squads-under-a-campaign
    const adsquads = await client.requestReports(this.type, config.ad_account, config.page);

    const report = adsquads.data.map((entity: any) => {
      const fixed = entity['adsquad'];
      fixed.ad_squad_id = fixed.id;
      fixed.ad_squad_name = fixed.name;
      fixed.ad_squad_status = fixed.status;
      fixed.daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null;
      fixed.bid = fixed.bid_micro ? fixed.bid_micro / 1000000 : null;

      delete fixed.id;
      delete fixed.name;
      delete fixed.status;
      delete fixed.daily_budget_micro;
      delete fixed.bid_micro;

      if ('targeting' in fixed) {
        delete fixed.targeting;
      }

      return fixed;
    });

    return new DataResponse(report, adsquads.extras);
  }
}
