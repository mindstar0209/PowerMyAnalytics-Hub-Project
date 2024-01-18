import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AppleSearchAdsAccount} from '../../../applesearchads.account';

export class AppleSearchAdsAdGroupsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'adgroups';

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
      .map((adGroup: any) => {
        const campaignId = adGroup.metadata.campaignId;
        const adGroupId = adGroup.metadata.adGroupId;
        // When no data provided by the API only the date field return
        if (Object.keys(adGroup.granularity[0]).length > 1) {
          return adGroup.granularity.map((datum: any) => {
            datum.campaignId = campaignId;
            datum.adGroupId = adGroupId;
            delete datum.avgCPM;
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

  reportQueries(account: AppleSearchAdsAccount): Dictionary[] {
    const campaigns = account.campaigns ?? {};

    return Object.keys(campaigns).map(id => ({orgId: account.id, campaignId: id}));
  }
}
