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
      .map((campaign: any) => {
        const campaignId = campaign.metadata.campaignId;
        const adGroupId = campaign.metadata.adGroupId;
        const orgId = campaign.metadata.orgId;
        const keywordId = campaign.metadata.keywordId;
        const keyword = campaign.metadata.keyword;
        const keywordStatus = campaign.metadata.keywordStatus;
        const keywordDisplayStatus = campaign.metadata.keywordDisplayStatus;
        const bidAmount = campaign.metadata.bidAmount.amount;
        // When no data provided by the API only the date field return
        if (Object.keys(campaign.granularity[0]).length > 1) {
          return campaign.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            datum.adGroupId = adGroupId;
            datum.orgId = orgId;
            datum.keywordId = keywordId;
            datum.keyword = keyword;
            datum.keywordStatus = keywordStatus;
            datum.keywordDisplayStatus = keywordDisplayStatus;
            delete datum.avgCPT;
            delete datum.avgCPA;
            delete datum.conversionRate;

            return datum;
          });
        } else {
          // padding only on first page with start and end date
          return [
            {date: toShortISO(dateRange.start), campaignId, adGroupId, orgId, keyword, keywordId, bidAmount},
            {date: toShortISO(dateRange.end), campaignId, adGroupId, orgId, keyword, keywordId, bidAmount},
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
