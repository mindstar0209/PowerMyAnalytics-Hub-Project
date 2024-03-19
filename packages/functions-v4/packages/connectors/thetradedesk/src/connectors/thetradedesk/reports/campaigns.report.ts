import {DateRange} from '@pma/shared/interfaces/date-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskBaseReport, TheTradeDeskReportConfig} from './_baseReport';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {pick} from 'lodash';

export class TheTradeDeskCampaignsReport extends TheTradeDeskBaseReport {
  type = 'campaigns';
  path = 'campaign';

  groupKeys = ['advertiser_id'];

  async report(account: TheTradeDeskAccount, dateRange: DateRange, config: TheTradeDeskReportConfig) {
    return await super.report(account, dateRange, config);
  }

  buildData(data: DataResponse): DataResponse {
    return data.map((datum: any) => {
      const campaignData: any = pick(datum, [
        'CampaignId',
        'CampaignName',
        'CampaignType',
        'Budget',
        'DailyBudget',
        'DailyBudgetInImpressions',
        'StartDate',
        'EndDate',
        'MinimumAdGroupSpendInAdvertiserCurrency',
        'PacingMode',
      ]);
      campaignData.date = datum.StartDate;
      campaignData.Campaign = {
        Description: datum.Description,
        Availability: datum.Availability,
        CreatedAtUTC: datum.CreatedAtUTC,
        LastUpdatedAtUTC: datum.LastUpdatedAtUTC,
        BudgetInImpressions: datum.BudgetInImpressions,
        CustomLabels: datum.CustomLabels.join(','),
      };

      return campaignData;
    });
  }

  queries(account: TheTradeDeskAccount) {
    return [];
  }

  reportQueries(account: TheTradeDeskAccount) {
    return super.queries(account);
  }
}
