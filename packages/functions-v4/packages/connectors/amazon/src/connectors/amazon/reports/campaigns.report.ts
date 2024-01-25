import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonBaseDimensionsReport} from './_baseDimensionsReport';

export class AmazonCampaignsReport extends AmazonBaseDimensionsReport {
  type = 'campaigns';

  buildData(res: DataResponse, campaignType: string, vendor: string) {
    if (campaignType === 'sp' || campaignType === 'sb') {
      res = new DataResponse(res.data.campaigns, res.extras);
    }

    return res.map(datum => {
      datum.campaignName = datum.name;
      delete datum.name;

      delete datum.bidding;
      delete datum.creative;
      delete datum.dynamicBidding;
      delete datum.smartDefault;

      if (campaignType === 'sp') {
        datum.campaignTargetingType = datum.targetingType; // #3527
        datum.dailyBudget = datum.budget.budget;
        delete datum.budget;
        delete datum.targetingType;
      }

      if (campaignType === 'sb') {
        datum.isMultiAdGroupsEnabled = datum.isMultiAdGroupsEnabled ? 1 : 0;
        datum.newCampaignId = datum.campaignId;
        datum.campaignId = parseInt(datum.campaignId);
      }

      if (campaignType === 'sd') {
        // build date fields from YYYYMMDD
        ['startDate', 'endDate'].forEach(d => {
          if (datum[d]) {
            datum[d] = datum[d].slice(0, 4) + '-' + datum[d].slice(4, 6) + '-' + datum[d].slice(6, 8);
          }
        });
      }

      datum.status = datum.endDate ? (datum.endDate < toShortISO(new Date()) ? 'Ended' : 'Running') : 'Running';

      datum.profileType = vendor; // required for calculating Orders and Sales formulas https://advertising.amazon.com/help/ref=ams_head_help?entityId=ENTITY1JL1IRSSRZXDY#GG44RFW942U9F6F5

      return datum;
    });
  }
}
