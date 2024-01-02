import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';

export class AppleSearchAdsAdsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'ads';

  buildData(res: DataResponse): any {
    return res;
  }
}
