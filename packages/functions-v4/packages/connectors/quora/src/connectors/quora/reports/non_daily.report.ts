import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {QuoraAccount} from '../../../quora.account';
import {QuoraAuth} from '../../../auth/quora.auth';
import {
  fixCurrencyFields,
  quoraConversionTypes,
  quoraCurrencyFields,
  quoraFields,
  quoraMetrics,
  quoraRequiredFields,
  reportLevel,
} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {toShortISO} from '@pma/shared/utils/date/date';
import url from 'url';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface QuoraNonDailyReportConfig extends ReportDataConfig {
  attribution_windows?: string;
  offset?: number;
}

export class QuoraNonDailyReport extends ConnectorReport<QuoraAccount, QuoraNonDailyReportConfig> {
  type = 'non_daily';

  isLive = true;
  isOverrideDb = false;

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraNonDailyReportConfig) {
    const client = QuoraAuth.getClient(account);

    const fields = subsetFields(
      quoraMetrics.concat(Object.values(quoraFields).reduce((a, b) => a.concat(b), [])),
      quoraRequiredFields
    );

    const params: any = {
      level: reportLevel(fields),
      offset: config.page || 0,
      fields: fields.join(','),
      attributionWindows:
        config.attribution_windows === undefined || config.attribution_windows === ''
          ? 'CLICK_28_DAY,VIEW_1_DAY'
          : config.attribution_windows,
      conversionTypes: quoraConversionTypes.join(','),
      startDate: toShortISO(dateRange.start),
      endDate: toShortISO(dateRange.end),
    };

    const request = await client.requestReport(account.id, params);

    const report = request.map((datum: any) => {
      datum.date = dateRange.start;

      fixCurrencyFields(datum, quoraCurrencyFields);

      const utm: any = {};
      const landingURL = datum.landingURL;
      // destination_url not always contains utm data. utm_source is required
      if (landingURL && landingURL.indexOf('utm_source') > -1) {
        const params = new url.URLSearchParams(url.parse(landingURL).query || undefined);
        utm.source = params.get('utm_source');
        utm.medium = params.get('utm_medium');
        utm.campaign = params.get('utm_campaign');
        utm.content = params.get('utm_content');
        utm.term = params.get('utm_term');
      }

      return {
        ...datum,
        utm,
      };
    });

    return new DataResponse(report.data, request.extras);
  }

  queries(account: QuoraAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: QuoraAccount) {
    const adAccounts = account.accounts ?? [];
    return adAccounts.map(a => ({account_id: a.id, attribution_windows: ''}));
  }
}
