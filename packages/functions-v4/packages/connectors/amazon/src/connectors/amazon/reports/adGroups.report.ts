import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonBaseDimensionsReport} from './_baseDimensionsReport';

export class AmazonAdGroupsReport extends AmazonBaseDimensionsReport {
  type = 'adGroups';

  joins = {campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId']}};

  buildData(res: DataResponse, campaignType: string): DataResponse {
    if (campaignType !== 'sp') {
      res = res = new DataResponse(res.data.adGroups, res.extras);
    }

    return res.map(datum => {
      datum.adGroupName = datum.name;
      delete datum.name;

      return datum;
    });
  }
}
