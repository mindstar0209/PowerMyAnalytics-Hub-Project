import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsAdGroupsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'adgroups';

  buildData(res: DataResponse): any {
    return res;
  }
}
