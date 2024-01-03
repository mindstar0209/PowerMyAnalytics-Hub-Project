import {AppleSearchAdsAccount} from '../../../applesearchads.account';
import {AppleSearchAdsBaseInsightsReport} from './base_insights.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class AppleSearchAdsCampaignsReport extends AppleSearchAdsBaseInsightsReport {
  type = 'campaigns';

  queries(account: AppleSearchAdsAccount): Dictionary[] {
    return [{account_id: account.id}];
  }

  buildData(res: DataResponse): any {
    res.map(datum => {
      const title = datum.data.total;

      return title;
    });
  }
}
