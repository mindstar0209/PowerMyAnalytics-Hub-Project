import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';

export class AppleSearchAdsCampaignsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'campaigns';

  joins = {
    campaigns_dimensions: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'account_id']},
  };

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }
    return res
      .map((campaign: any) => {
        const campaignId = campaign.metadata.campaignId;
        // When no data provided by the API only the date field return
        if (Object.keys(campaign.granularity[0]).length > 1) {
          return campaign.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            delete datum.avgCPM;
            delete datum.avgCPT;
            delete datum.avgCPA;
            delete datum.conversionRate;

            return datum;
          });
        } else {
          // padding only on first page with start and end date
          return [
            {date: toShortISO(dateRange.start), campaignId},
            {date: toShortISO(dateRange.end), campaignId},
          ];
        }
      })
      .flatten(1);
  }

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    return [{account_id: account.id}];
  }

  reportQueries(account: AppleSearchAdsAccount): Dictionary[] {
    return this.queries(account);
  }
}
