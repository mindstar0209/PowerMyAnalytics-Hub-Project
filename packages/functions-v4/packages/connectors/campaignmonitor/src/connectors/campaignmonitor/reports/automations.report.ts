import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {CampaignMonitorAuth} from '../../../auth/campaignmonitor.auth';
import * as httpErrors from 'http-errors';
import {toShortISO} from '@pma/shared/utils/date/date';
import {CampaignMonitorBaseReportConfig} from './_base.report';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export type CampaignMonitorAutomationsReportConfig = CampaignMonitorBaseReportConfig & {
  journey_id: string;
};

export class CampaignMonitorAutomationsReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorAutomationsReportConfig
> {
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

    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }
    const today = toShortISO(new Date());

    // query one journey
    // https://www.campaignmonitor.com/api/v3-3/journeys/#getting-journey-summary
    const res = await client.getJourneysReport(config.journey_id);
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
