import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {QuoraAccount} from '../../../quora.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {quoraCurrencyFields, quoraFields, quoraMetrics, quoraRequiredFields} from '../constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import url from 'url';

export class QuoraNonDailyReport extends BaseQuoraReport {
  type = 'non_daily';

  level = '';

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    // fields might be empty
    if (!config.fields) {
      return new DataResponse([]);
    }

    // level is empty and get value here to support non-daily reports AD AD_SET CAMPAIGN and ACCOUNT levels
    this.level = super.reportLevel(this.buildFields(config));

    return await super.report(account, dateRange, config);
  }

  buildFields(config: QuoraReportDataConfig): string[] {
    return subsetFields(
      quoraMetrics.concat(Object.values(quoraFields).reduce((a, b) => a.concat(b), [])),
      config.fields,
      quoraRequiredFields
    );
  }

  buildData(data: DataResponse, dateRange: DateRange): DataResponse {
    return data.map((datum: any) => {
      datum.date = dateRange.start;

      this.fixCurrencyFields(datum, quoraCurrencyFields);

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
  }
}
