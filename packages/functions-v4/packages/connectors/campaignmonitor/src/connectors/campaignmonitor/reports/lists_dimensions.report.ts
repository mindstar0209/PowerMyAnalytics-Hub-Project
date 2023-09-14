import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {validateSubAccount} from './util';

export class CampaignMonitorListsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'lists_dimensions';

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await validateSubAccount(account, config);

    const listsDimensions = await client.getLists(config.client_id);

    return listsDimensions.map((l: any) => ({list_id: l.ListID, list_name: l.Name}));
  }
}
