import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import * as httpErrors from 'http-errors';
import {toShortISO} from '@pma/shared/utils/date/date';

export interface CampaignMonitorBaseReportConfig extends ReportDataConfig {
  client_id: string;
}

export abstract class BaseCampaignMonitorReport extends LifetimeConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseReportConfig
> {
  type = '';

  dataAvailabilityDescription = 'Lifetime report - data is a snapshot of the current state';
  dataAvailabilityDays = {start: 0, end: 0};

  maxReportDays = Infinity;

  today = toShortISO(new Date());

  async validateClients(account: CampaignMonitorAccount, config: CampaignMonitorBaseReportConfig) {
    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }
  }
}
