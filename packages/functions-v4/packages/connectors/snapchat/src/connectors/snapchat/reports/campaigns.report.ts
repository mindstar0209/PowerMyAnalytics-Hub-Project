import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAdAccount} from './util';
import {SnapchatReportDataConfig} from '../constants';
import {SnapchatDimensionsBaseReport} from './_base.dimensions.report';

export class SnapchatCampaignsReport extends SnapchatDimensionsBaseReport {
  type = 'campaigns';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-campaigns
    const req = await client.requestReports(this.type, config.page, config.ad_account);

    return req.map((entity: any) => {
      const fixed = entity['campaign'];
      fixed.campaign_id = fixed.id;
      fixed.campaign_name = fixed.name;
      fixed.campaign_status = fixed.status;
      fixed.campaign_daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null; // name changed because of join - common field with adsquads
      fixed.lifetime_spend_cap = fixed.lifetime_spend_cap_micro ? fixed.lifetime_spend_cap_micro / 1000000 : null;

      delete fixed.id;
      delete fixed.name;
      delete fixed.status;
      delete fixed.daily_budget_micro;
      delete fixed.lifetime_spend_cap_micro;
      delete fixed.ad_account_id; // got 'ad_account' from config

      return fixed;
    });
  }
}
