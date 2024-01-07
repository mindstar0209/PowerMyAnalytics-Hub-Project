import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsAdGroupsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'adgroups';

  buildData(res: DataResponse): any {
    if (res.length === 0) {
      return new DataResponse([]);
    }
    return res
      .map((datum: any) => {
        const campaignId = datum.metadata.campaignId;
        const adGroupId = datum.metadata.adGroupId;
        const padding = datum.granularity[0];
        const objectLength = Object.keys(padding).length;
        if (objectLength > 1) {
          return datum.granularity.map((granu: any) => {
            granu.campaignId = campaignId;
            granu.adGroupId = adGroupId;
            delete granu.installs;

            return granu;
          });
        } else {
          // padding only on first page with start and end date
          datum.granularity[0].campaignId = campaignId;
          datum.granularity[0].adGroupId = adGroupId;
          datum.granularity.at(-1).campaignId = campaignId;
          datum.granularity.at(-1).adGroupId = adGroupId;
          return [datum.granularity[0], datum.granularity.at(-1)];
        }
      })
      .flatten(1);
  }
}
