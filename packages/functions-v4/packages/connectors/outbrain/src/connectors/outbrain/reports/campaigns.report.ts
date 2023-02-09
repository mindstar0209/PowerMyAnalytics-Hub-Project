import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import * as url from 'url';

export interface OutbrainCampaignsReportConfig extends ReportDataConfig {
  marketer_id: string;
  page?: number;
}

export class OutbrainCampaignsReport extends DateInvariantConnectorReport<
  OutbrainAccount,
  OutbrainCampaignsReportConfig
> {
  type = 'campaigns';
  // TODO should we add date column?

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    const client = OutbrainAuth.getClient(account);

    const campaigns = await client.campaigns(config.marketer_id, config.page);
    return campaigns.map(datum => {
      const utm: any = {};
      const destination_url = datum.suffixTrackingCode ? datum.suffixTrackingCode : null;
      // destinationUrl not always contains utm data. utm_source is required
      if (destination_url && destination_url.indexOf('utm_source') > -1) {
        const params = new url.URLSearchParams(
          url.parse('https://powermyanalytics.com/?' + destination_url).query || undefined
        ); // pma prefix is a hack because prefixTrackingCode is not working, full destination URLs are in the Promotion Link level.
        utm.source = params.get('utm_source');
        utm.medium = params.get('utm_medium');
        utm.campaign = params.get('utm_campaign');
        utm.content = params.get('utm_content');
        utm.term = params.get('utm_term');
      }
      return {
        campaign_id: datum.id,
        campaign_name: datum.name,
        created_at: datum.creationTime,
        updated_at: datum.lastModified,
        currency: datum.currency,
        budget: datum.budget.amount,
        content_type: datum.contentType,
        status: datum.liveStatus.campaignOnAir,
        objective: datum.objective,
        cpc: datum.cpc,
        startDate: datum.budget.startDate,
        endDate: datum.budget.endDate,
        budget_type: datum.budget.type,
        destination_url,
        utm,
      };
    });
  }

  queries(account: OutbrainAccount) {
    // TODO
    /*
            const marketers = account.marketers || [];
        const configs = marketers.map(a => ({ marketer_id: a.id }));
        const performanceConfigs = marketers.map(a => ({ marketer_id: a.id, conversion_type: '' }));
        const tasks = {};
        outbrainDimensionsTypes.forEach(t => (tasks[t] = configs));
        outbrainPerformanceTypes.forEach(t => (tasks[t] = performanceConfigs));
        return tasks;

    */
    return [];
  }
}
