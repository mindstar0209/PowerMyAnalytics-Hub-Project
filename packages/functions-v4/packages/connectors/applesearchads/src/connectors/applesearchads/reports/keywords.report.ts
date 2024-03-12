import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';

export class AppleSearchAdsKeywordsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'keywords';

  isLive = false;

  joins = {
    campaigns_dimensions: {canUseQuery: true, isUnique: true, keys: ['campaignId', 'orgId']},
    adgroups_dimensions: {canUseQuery: true, isUnique: true, keys: ['adGroupId', 'orgId']},
  };

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }

    return res
      .map((ck: any) => {
        const campaignId = ck.metadata.campaignId;
        const adGroupId = ck.metadata.adGroupId;
        const orgId = ck.metadata.orgId;
        const keywordId = ck.metadata.keywordId;
        const keyword = ck.metadata.keyword;
        const keywordStatus = ck.metadata.keywordStatus;
        const keywordDisplayStatus = ck.metadata.keywordDisplayStatus;
        const bidAmount = ck.metadata.bidAmount.amount;
        // When no data provided by the API only the date field return
        if (Object.keys(ck.granularity[0]).length > 1) {
          return ck.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            datum.adGroupId = adGroupId;
            datum.orgId = orgId;
            datum.keywordId = keywordId;
            datum.keyword = keyword;
            datum.keywordStatus = keywordStatus;
            datum.keywordDisplayStatus = keywordDisplayStatus;
            datum.bidAmount = bidAmount;
            delete datum.avgCPT;
            delete datum.avgCPA;
            delete datum.conversionRate;

            return datum;
          });
        } else {
          // returns only dimensions data when no daily data
          return [
            {
              date: toShortISO(dateRange.start),
              campaignId,
              adGroupId,
              orgId,
              keyword,
              keywordId,
              keywordStatus,
              bidAmount,
            },
            {
              date: toShortISO(dateRange.end),
              campaignId,
              adGroupId,
              orgId,
              keyword,
              keywordId,
              keywordStatus,
              bidAmount,
            },
          ];
        }
      })
      .flatten(1);
  }

  reportQueries(account: AppleSearchAdsAccount): Dictionary[] {
    const campaigns = account.campaigns ?? {};

    return Object.keys(campaigns).map(id => ({orgId: account.id, campaignId: id}));
  }
}
