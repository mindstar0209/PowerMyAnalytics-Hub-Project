import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class AppleSearchAdsAdsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'ads';

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }

    return res
      .map((ad: any) => {
        const campaignId = ad.metadata.campaignId;
        const adGroupId = ad.metadata.adGroupId;
        // When no data provided by the API only the date field return
        if (Object.keys(ad.granularity[0]).length > 1) {
          return ad.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            datum.adGroupId = adGroupId;
            delete datum.avgCPT;
            delete datum.avgCPA;
            delete datum.conversionRate;

            return datum;
          });
        } else {
          // padding only on first page with start and end date
          return [
            {date: toShortISO(dateRange.start), campaignId, adGroupId},
            {date: toShortISO(dateRange.end), campaignId, adGroupId},
          ];
        }
      })
      .flatten(1);
  }
}
