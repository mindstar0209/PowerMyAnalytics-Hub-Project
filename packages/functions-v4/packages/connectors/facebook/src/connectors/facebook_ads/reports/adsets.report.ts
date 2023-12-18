import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {adsetsCurrencyFields, adsetsFields, effectiveStatus, FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsAdsetsReport extends DateInvariantConnectorReport<
  FacebookAdsAccount,
  FacebookAdsReportDataConfig
> {
  type = 'adsets';

  joins = {campaigns: {isUnique: true, keys: ['campaign_id']}};

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const fields = subsetFields(adsetsFields.concat(adsetsCurrencyFields), config.fields);
    const limit = (config.page ? config.page.limit : null) || 100;
    const after = config.page ? config.page.after || undefined : undefined;

    const adsets = await client.adSets(
      config.account,
      fields,
      {
        effective_status: effectiveStatus,
        limit,
      },
      after
    );

    const report = adsets.data.map((d: any) => {
      if (d.id) {
        d.adset_id = d.id;
        delete d.id;
      }
      // Extract attribution settings
      const clickWindow = d.attribution_spec
        ? d.attribution_spec.find(({event_type}: any) => event_type === 'CLICK_THROUGH')
        : null;
      d.click_attribution = clickWindow ? clickWindow.window_days : 0;
      const viewWindow = d.attribution_spec
        ? d.attribution_spec.find(({event_type}: any) => event_type === 'VIEW_THROUGH')
        : null;
      d.view_attribution = viewWindow ? viewWindow.window_days : 0;
      delete d.attribution_spec;
      // Update fields names
      d.adset_name = d.name;
      delete d.name;
      d.stop_time = d.end_time; // Don't remove end_time, people might be using
      adsetsCurrencyFields.forEach(f => {
        d[`adset_${f}`] = d[f] ? Number(d[f]) / 100 : null;
        delete d[f];
      });
      // This field can be very long
      if (d.promoted_object && d.promoted_object.pixel_rule) {
        delete d.promoted_object.pixel_rule;
      }
      return d;
    });

    return new DataResponse(report, adsets.extras);
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
