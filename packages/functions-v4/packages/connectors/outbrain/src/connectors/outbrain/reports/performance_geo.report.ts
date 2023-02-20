import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {_baseReport, OutbrainCampaignsReportConfig} from './_base.report';

export class OutbrainPerformanceGeoReport extends _baseReport {
  type = 'performance_geo';
  params = {breakdown: 'region'};
  endpoint = 'geo';

  isCache = false;
  isOverrideDb = false;

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainCampaignsReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: any[], startDate?: string): any[] {
    return data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: startDate,
            region_code: datum.metadata.code,
            region_name: datum.metadata.name,
            country_code: datum.metadata.countryCode,
            country_name: datum.metadata.countryName,
            campaign_id: campaign.campaignId,
            ...datum.metrics,
          };
        });
      })
      .reduce((a: any, b: any) => a.concat(b), []);
  }
}
