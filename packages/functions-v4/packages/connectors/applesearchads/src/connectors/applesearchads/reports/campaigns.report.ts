import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsCampaignsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'campaigns';

  buildData(res: DataResponse): DataResponse {
    if (res.length === 0) {
      return new DataResponse([]);
    }
    return res
      .map((datum: any) => {
        const campaignId = datum.metadata.campaignId;
        const padding = datum.granularity[0];
        const objectLength = Object.keys(padding).length;
        if (objectLength > 1) {
          return datum.granularity.map((granu: any) => {
            granu.campaignId = campaignId;
            delete granu.installs;

            return granu;
          });
        } else {
          // padding only on first page with start and end date
          datum.granularity[0].campaignId = campaignId;
          datum.granularity.at(-1).campaignId = campaignId;
          return [datum.granularity[0], datum.granularity.at(-1)];
        }
      })
      .flatten(1);
  }

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
