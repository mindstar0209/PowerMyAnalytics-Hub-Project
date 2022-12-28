import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {AdRollBaseReport, AdRollInsightsReportConfig} from './_base.report';

export class AdRollCampaignsReport extends AdRollBaseReport {
  type = 'campaigns';

  async report(account: AdRollAccount, dateRange: DateRange, config: AdRollInsightsReportConfig) {
    const client = AdRollAuth.getClient(account);

    const currency = this.getAdvertisableCurrency(account, config.eid);
    const campaigns = await client.campaignsReport(config.eid, dateRange, currency, config.fields);

    const report = flatArrayList(
      campaigns.data.advertisable.byEID.campaigns.map((campaign: any) => {
        return campaign.metrics.byDate.map((datum: any) => {
          return Object.assign({eid: config.eid, campaign_eid: campaign.eid, campaign_name: campaign.name}, datum);
        });
      })
    );
    return new DataResponse(report);
  }
}
