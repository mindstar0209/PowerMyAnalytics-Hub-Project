import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import * as httpErrors from 'http-errors';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CampaignMonitorBaseReportConfig} from './_base.report';

export interface CampaignMonitorBaseDimensionsConfig extends ReportDataConfig {
  client_id: string;
}

export class CampaignMonitorBaseDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseDimensionsConfig
> {
  type = '';

  dataAvailabilityDescription = 'Lifetime report - data is a snapshot of the current state';
  dataAvailabilityDays = {start: 0, end: 0};

  async validateClients(account: CampaignMonitorAccount, config: CampaignMonitorBaseReportConfig) {
    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }
  }
}
