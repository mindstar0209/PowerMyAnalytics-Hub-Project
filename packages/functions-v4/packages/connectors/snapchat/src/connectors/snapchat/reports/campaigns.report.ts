import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import {validateAdAccount} from './util';
import {SnapchatDimensionsReportDataConfig} from '../constants';
import {SnapchatBaseDimensionsReport} from './_base.dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class SnapchatCampaignsReport extends SnapchatBaseDimensionsReport {
  type = 'campaigns';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatDimensionsReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-campaigns
    const campaigns = await client.requestReports(this.type, config.ad_account, config.page);

    const report = campaigns.data.map((entity: any) => {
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

    return new DataResponse(report, campaigns.extras);
  }
}
