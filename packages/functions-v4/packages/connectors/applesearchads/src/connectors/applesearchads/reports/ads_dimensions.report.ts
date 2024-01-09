import {AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsAdsDimensionsReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'ads_dimensions';
  path = 'ads/find';

  buildData(res: DataResponse): any {
    return res.map(datum => {
      datum.campaignId = datum.id;
      delete datum.id;

      return {...datum};
    });
  }
}
