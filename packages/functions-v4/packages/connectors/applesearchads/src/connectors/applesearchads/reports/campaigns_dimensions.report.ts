import {AppleSearchAdsBaseDimensionsReport} from './base_dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsCampaignsDimensionsReport extends AppleSearchAdsBaseDimensionsReport {
  type = 'campaigns_dimensions';
  path = 'campaigns/find';

  buildData(res: DataResponse): any {
    return res.map(datum => {
      datum.campaignId = datum.id;
      datum.campaignName = datum.name;
      datum.budgetOrders = datum.budgetOrders?.join(',');
      datum.servingStateReasons = datum.servingStateReasons?.join(',');
      datum.countriesOrRegions = datum.countriesOrRegions?.join(',');
      datum.supplySources = datum.supplySources?.join(',');
      delete datum.id;
      delete datum.name;
      return {...datum};
    });
  }
}
