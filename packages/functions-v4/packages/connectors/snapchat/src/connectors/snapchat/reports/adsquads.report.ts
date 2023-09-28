import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAdAccount} from './util';
import {SnapchatReportDataConfig} from '../constants';
import {SnapchatDimensionsBaseReport} from './_base.dimensions.report';

export class SnapchatAdsquadsReport extends SnapchatDimensionsBaseReport {
  type = 'adsquads';

  joins = {
    campaigns: {isUnique: true, keys: ['campaign_id']},
  };

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-ad-squads-under-a-campaign
    const req = await client.requestReports(this.type, config.page, config.ad_account);

    return req.map((entity: any) => {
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
  }
}
