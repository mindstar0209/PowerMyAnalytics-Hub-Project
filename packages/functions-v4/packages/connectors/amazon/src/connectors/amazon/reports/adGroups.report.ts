import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonBaseDimensionsReport} from './_baseDimensionsReport';

export class AmazonAdGroupsReport extends AmazonBaseDimensionsReport {
  type = 'adGroups';

  joins = {campaigns: {canUseQuery: true, isUnique: true, keys: ['campaignId']}};

  buildData(res: DataResponse, campaignType: string): DataResponse {
    if (campaignType === 'sp' || campaignType === 'sb') {
      res = new DataResponse(res.data.adGroups, res.extras);
    }

    if (campaignType === 'sb') {
      return res.map(datum => {
        datum.adGroupName = datum.name;
        datum.newAdGroupId = datum.adGroupId;
        datum.adGroupId = parseInt(datum.adGroupId);
        datum.newCampaignId = datum.campaignId;
        datum.campaignId = parseInt(datum.campaignId);
        delete datum.name;

        return datum;
      });
    }

    return res.map(datum => {
      datum.adGroupName = datum.name;
      delete datum.name;

      return datum;
    });
  }
}
