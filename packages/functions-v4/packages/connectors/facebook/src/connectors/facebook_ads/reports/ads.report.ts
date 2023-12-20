import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {adsFields, effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsAdsReport extends DateInvariantConnectorReport<
  FacebookAdsAccount,
  FacebookAdsReportDataConfig
> {
  type = 'ads';

  joins = {
    creatives: {
      isUnique: true,
      keys: ['creative_id'],
      extra: {
        images: {
          isUnique: true,
          keys: ['image_hash'],
        },
      },
    },
    adsets: {
      isUnique: true,
      keys: ['adset_id'],
      extra: {
        campaigns: {
          isUnique: true,
          keys: ['campaign_id'],
        },
      },
    },
  };

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const limit = (config.page ? config.page.limit : null) || 500;
    const after = config.page ? config.page.after || undefined : undefined;
    const fields = subsetFields(adsFields, config.fields);

    const ads = await client.ads(
      config.account,
      fields,
      {
        effective_status: effectiveStatus,
        limit,
      },
      after
    );

    const report = ads.data.map((d: any) => {
      if (d.id) {
        d.ad_id = d.id;
        delete d.id;
        d.ad_status = d.status;
        delete d.status;
      }
      return d;
    });

    return new DataResponse(report, ads.extras);
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
