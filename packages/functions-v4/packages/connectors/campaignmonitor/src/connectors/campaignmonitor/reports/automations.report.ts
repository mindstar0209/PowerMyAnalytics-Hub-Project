import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {BaseCampaignMonitorReport, CampaignMonitorBaseReportConfig} from './_base.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export interface CampaignMonitorAutomationsReportConfig extends CampaignMonitorBaseReportConfig {
  journey_id: string;
}

export class CampaignMonitorAutomationsReport extends BaseCampaignMonitorReport {
  type = 'automations';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['automation_email_id'];

  maxReportDays = Infinity;

  joins = {automations_dimensions: {isUnique: true, keys: ['journey_id']}};

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorAutomationsReportConfig) {
    const client = CampaignMonitorAuth.getClient(account);

    super.validateClients(account, config);

    const today = toShortISO(new Date());

    // query one journey
    // https://www.campaignmonitor.com/api/v3-3/journeys/#getting-journey-summary
    const res = await client.getJourneysReport(config.journey_id);

    console.log('logging res from report method in automations.report.ts', res);
    const report = res.Emails.map((e: any) => {
      e.email_id = e.EmailID;
      delete e.EmailID;
      e.email_name = e.Name;
      delete e.Name;
      return {
        date: today,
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
