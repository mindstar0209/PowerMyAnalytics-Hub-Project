import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollAuth} from '../../../auth/adroll.auth';
import {getUtmParams} from '@pma-functions/shared/src/utm/utm';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';
import {AdRollBaseReport, AdRollInsightsReportConfig} from './_adroll.base.report';

export class AdRollAdsReport extends AdRollBaseReport {
  type = 'ads';

  async report(account: AdRollAccount, dateRange: DateRange, config: AdRollInsightsReportConfig) {
    const client = AdRollAuth.getClient(account);
    const currency = this.getAdvertisableCurrency(account, config.eid);

    const req = await client.adsReport(config.eid, dateRange, currency, config.fields);

    const report = flatArrayList(
      req.data.advertisable.byEID.campaigns.map((campaign: any) => {
        return campaign.adgroups.map((adgroup: any) => {
          return adgroup.ads.map((ad: any) => {
            const destination_url = ad.destinationURL;
            const utm = getUtmParams(destination_url);
            return ad.metrics.byDate.map((datum: any) => {
              return Object.assign(
                {
                  eid: config.eid,
                  campaign_eid: campaign.eid,
                  campaign_name: campaign.name,
                  adgroup_eid: adgroup.eid,
                  adgroup_name: adgroup.name,
                  ad_eid: ad.eid,
                  ad_name: ad.name,
                  destination_url,
                  utm,
                },
                datum
              );
            });
          });
        });
      }),
      Infinity
    );
    return new DataResponse(report);
  }
}
