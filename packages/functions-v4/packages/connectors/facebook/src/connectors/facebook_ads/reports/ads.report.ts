import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAccount} from '../../../facebook.account';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {adsFields, effectiveStatus, FacebookAdsReportDataConfig} from '../constants';

export class FacebookAdsAdsReport extends DateInvariantConnectorReport<FacebookAccount, FacebookAdsReportDataConfig> {
  type = 'ads';

  joins = {
    creatives: {
      isUnique: true,
      keys: ['creative_id'],
    },
    adsets: {
      isUnique: true,
      keys: ['adset_id'],
    },
  };

  async report(account: FacebookAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAuth.getClient(account);

    const fields = subsetFields(adsFields, config.fields);
    const limit = (config.page ? config.page.limit : null) || 500;
    const after = config.page ? config.page.after || undefined : undefined;

    const ads = await client.ads(config.account, fields, {effective_status: effectiveStatus, limit}, after);

    return ads.map((d: any) => {
      if (d.id) {
        d.ad_id = d.id;
        delete d.id;
        d.ad_status = d.status;
        delete d.status;
      }
      return d;
    });
  }

  queries(account: FacebookAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }
}
