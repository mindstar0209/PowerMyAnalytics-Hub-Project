import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import * as httpErrors from 'http-errors';

export interface CampaignMonitorBaseReportConfig extends ReportDataConfig {
  client_id: string;
}

export function validateClient(account: CampaignMonitorAccount, config: CampaignMonitorBaseReportConfig) {
  const adClient = (account.clients ?? []).find(a => a.id === config.client_id);
  if (!adClient) {
    throw new httpErrors.BadRequest('Client not found');
  }
}

export function getTodayDate() {
  return new Date();
}
