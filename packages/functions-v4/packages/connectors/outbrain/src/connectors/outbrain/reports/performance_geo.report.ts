import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAccount} from '../../../outbrain.account';
import {BasePerformanceReport, OutbrainReportDataConfig} from './_base.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class OutbrainPerformanceGeoReport extends BasePerformanceReport {
  type = 'performance_geo';

  endpoint = 'geo';
  breakdown = 'region';

  async report(account: OutbrainAccount, dateRange: DateRange, config: OutbrainReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse, startDate: string): DataResponse {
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
      .flatten();
  }
}
