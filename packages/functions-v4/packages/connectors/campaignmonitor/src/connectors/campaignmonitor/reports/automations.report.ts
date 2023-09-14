import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {CampaignMonitorBaseReportConfig, validateSubAccount} from './util';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

export interface CampaignMonitorAutomationsReportConfig extends CampaignMonitorBaseReportConfig {
  journey_id: string;
}

export class CampaignMonitorAutomationsReport extends LifetimeConnectorReport {
  type = 'automations';

  groupKeys = ['automation_email_id'];

  joins = {automations_dimensions: {isUnique: true, keys: ['journey_id']}};

  isQueriesOptional = true;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorAutomationsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await validateSubAccount(account, config);

    const automationReport = await client.getJourneyReport(config.journey_id);

    const today = new Date();

    return automationReport.map((e: any) => {
      e.email_id = e.EmailID;
      delete e.EmailID;
      e.email_name = e.Name;
      delete e.Name;

      return {
        date: today,
        automation: e,
      };
    });
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];

    return flatArrayList(
      clients.map(client => (client.journeys ?? []).map(j => ({journey_id: j, client_id: client.id})))
    );
  }
}
