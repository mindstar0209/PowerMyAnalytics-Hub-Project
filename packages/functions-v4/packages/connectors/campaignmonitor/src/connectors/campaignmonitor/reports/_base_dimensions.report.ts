import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {CampaignMonitorAccount} from '../../../campaignmonitor.account';
import {DateRange} from '../../../../../../../../shared/interfaces/date-range';
import * as httpErrors from 'http-errors';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {CampaignMonitorBaseReportConfig} from './_base.report';

export interface CampaignMonitorBaseDimensionsConfig extends ReportDataConfig {
  client_id: string;
}

export class CampaignMonitorBaseDimensionsReport extends DateInvariantConnectorReport<
  CampaignMonitorAccount,
  CampaignMonitorBaseDimensionsConfig
> {
  type = '';

  async validateClients(account: CampaignMonitorAccount, config: CampaignMonitorBaseReportConfig) {
    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }
  }

  async report(account: CampaignMonitorAccount, dateRange: DateRange, config: any) {
    const adClient = (account.clients || []).find(a => a.id === config.client_id);
    if (!adClient) {
      throw new httpErrors.BadRequest('Client not found');
    }

    const report: [] = [];

    return new DataResponse(report);
  }
}
