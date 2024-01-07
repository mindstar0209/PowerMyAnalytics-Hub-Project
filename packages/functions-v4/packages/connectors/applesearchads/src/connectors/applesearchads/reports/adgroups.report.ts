import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class AppleSearchAdsAdGroupsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'adgroups';

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }
    return res
      .map((campaign: any) => {
        const campaignId = campaign.metadata.campaignId;
        const adGroupId = campaign.metadata.adGroupId;
        // When no data provided by the API only the date field return
        if (Object.keys(campaign.granularity[0]).length > 1) {
          return campaign.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            datum.adGroupId = adGroupId;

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
