import {DateRange} from '@pma/shared/interfaces/date-range';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface CampaignMonitorAutomationsReportConfig extends CampaignMonitorBaseReportConfig {
  journey_id: string;
}

export class CampaignMonitorAutomationsReport extends BaseCampaignMonitorReport {
  type = 'automations';

  groupKeys = ['automation_email_id'];

  joins = {automations_dimensions: {isUnique: true, keys: ['journey_id']}};

  isQueriesOptional = true;

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorAutomationsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    await super.validateClients(account, config);

    const res = await client.getJourneysReport(config.journey_id);

    const report = res.at(0).Emails.map((e: any) => {
      e.email_id = e.EmailID;
      delete e.EmailID;
      e.email_name = e.Name;
      delete e.Name;

      return {
        date: this.today,
        automation: e,
      };
    });

    return new DataResponse(report);
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients ?? [];

    return flatArrayList(
      clients.map(client => (client.journeys ?? []).map(j => ({journey_id: j, client_id: client.id})))
    );
  }
}
