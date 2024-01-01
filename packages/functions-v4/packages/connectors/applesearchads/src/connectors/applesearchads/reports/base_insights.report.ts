import {DateRange} from '@pma/shared/interfaces/date-range';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsAuth} from '../../../auth/applesearchads.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface AppleSearchAdsReportDataConfig extends ReportDataConfig {
  campaignId?: string;
}

export interface AppleSearchAdsInsightParams {
  pagination: any;
}

export abstract class AppleSearchAdsBaseInsightsReport extends ConnectorReport<AppleSearchAdsAccount> {
  maxReportDays = 90;

  async report(account: AppleSearchAdsAccount, dateRange: DateRange, config: AppleSearchAdsReportDataConfig) {
    const client = AppleSearchAdsAuth.getClient(account);

    const path =
      this.type === 'campaigns' ? 'reports/campaigns' : `reports/campaigns/${config.campaignId}/${this.type}`;
    let body: any = {
      pagination: {
        limit: 1000,
        offset: config.page || 0,
      },
    };

    const selector = {
      ...body,
      orderBy: [{field: 'impressions', sortOrder: 'ASCENDING'}],
    };
    body = {
      selector,
      startTime: toShortISO(dateRange.start),
      endTime: toShortISO(dateRange.end),
      granularity: 'DAILY',
    };

    console.log('path', path);

    return (await client.insightsReport(path, body)).data.data.reportingDataResponse.row;
  }

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    const campaigns = account.campaigns ?? [];

    return campaigns.map(c => ({campaignId: c.id}));
  }
}
