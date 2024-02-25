import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class AppleSearchAdsKeywordsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'keywords';

  isLive = false;

  joins = {
    campaigns_dimensions: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'orgId']},
    adgroups_dimensions: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'orgId']},
    // ads_dimensions: {canUseQuery: true, isUnique: true, keys: ['adId', 'orgId']},
  };

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }
    return res
      .map((datum: any) => {
        const campaignId = datum.metadata.campaignId;
        const adGroupId = datum.metadata.adGroupId;
        const adId = datum.metadata.adId;
        const keywordId = datum.metadata.keywordId;
        const keyword = datum.metadata.keyword;
        const keywordStatus = datum.metadata.keywordStatus;
        const keywordDisplayStatus = datum.metadata.keywordDisplayStatus;

        console.log(datum.granularity);
        console.log(datum.metadata);
        // When no data provided by the API only the date field return
        if (Object.keys(datum.granularity[0]).length > 1) {
          return datum.granularity.map((datum: any) => {
            //     datum.campaignId = campaignId;
            //     datum.adGroupId = adGroupId;
            //     datum.adId = adId;
            //     delete datum.avgCPT;
            //     delete datum.avgCPA;
            //     delete datum.conversionRate;
            //
            //     return datum;
          });
          // } else {
          //   // padding only on first page with start and end date
          //   return [
          //     {date: toShortISO(dateRange.start), campaignId, adGroupId, adId},
          //     {date: toShortISO(dateRange.end), campaignId, adGroupId, adId},
          //   ];
        }
      })
      .flatten(1);
  }

  reportQueries(account: AppleSearchAdsAccount): Dictionary[] {
    const campaigns = account.campaigns ?? {};

    return Object.keys(campaigns).map(id => ({orgId: account.id, campaignId: id}));
  }
}
