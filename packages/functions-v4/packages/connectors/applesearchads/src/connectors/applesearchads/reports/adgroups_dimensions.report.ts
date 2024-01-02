import {AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsAdGroupsDimensionsReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'adgroups_dimensions';
  path = 'adgroups/find';

  buildData(res: DataResponse): any {
    return res;
  }
}
