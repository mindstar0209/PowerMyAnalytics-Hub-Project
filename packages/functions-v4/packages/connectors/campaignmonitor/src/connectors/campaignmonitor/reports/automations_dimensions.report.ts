import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {CampaignMonitorBaseDimensionsConfig, CampaignMonitorBaseDimensionsReport} from './_base_dimensions.report';
import {validateSubAccount} from './util';

export class CampaignMonitorAutomationsDimensionsReport extends CampaignMonitorBaseDimensionsReport {
  type = 'automations_dimensions';

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorBaseDimensionsConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await validateSubAccount(account, config);

    const journeys = await client.getJourneys(config.client_id);

    return journeys.map((a: any) => ({
      journey_id: a.JourneyID,
      journey_name: a.Name,
      journey_status: a.Status,
    }));
  }
}
