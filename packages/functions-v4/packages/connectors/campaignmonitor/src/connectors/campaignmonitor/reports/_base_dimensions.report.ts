import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface CampaignMonitorBaseDimensionsConfig extends ReportDataConfig {
  page?: number;
  client_id: string;
}

export abstract class CampaignMonitorBaseDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseDimensionsConfig
> {
  abstract type: string;

  queries(account: CampaignMonitorAccount): Dictionary[] {
    const clients = account.clients ?? [];

    return clients.map(client => ({client_id: client.id}));
  }
}
