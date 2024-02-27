import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class AppleSearchAdsSearchtermsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'searchterms';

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
      .map((campaign: any) => {
        const campaignId = campaign.metadata.campaignId;
        const adGroupId = campaign.metadata.adGroupId;
        const orgId = campaign.metadata.orgId;
        const keywordId = campaign.metadata.keywordId;
        const keyword = campaign.metadata.keyword;
        const keywordStatus = campaign.metadata.keywordStatus;
        const keywordDisplayStatus = campaign.metadata.keywordDisplayStatus;
        const searchTermText = campaign.metadata.searchTermText;
        const searchTermSource = campaign.metadata.searchTermSource;
        // When no data provided by the API only the date field return
        return campaign.granularity.map((datum: any) => {
          datum.campaignId = campaignId;
          datum.adGroupId = adGroupId;
          datum.orgId = orgId;
          datum.keywordId = keywordId;
          datum.keyword = keyword;
          datum.keywordStatus = keywordStatus;
          datum.keywordDisplayStatus = keywordDisplayStatus;
          datum.searchTermText = searchTermText;
          datum.searchTermSource = searchTermSource;
          delete datum.avgCPT;
          delete datum.avgCPA;
          delete datum.conversionRate;

          return datum;
        });
      })
      .flatten(1);
  }

  reportQueries(account: AppleSearchAdsAccount): Dictionary[] {
    const campaigns = account.campaigns ?? {};

    return Object.keys(campaigns).map(id => ({orgId: account.id, campaignId: id}));
  }
}
