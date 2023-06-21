import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {QuoraAccount} from '../../../quora.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import url from 'url';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {flatArrayList} from '@pma-functions/shared/src/flat-array/flat-array';

export class QuoraNonDailyReport extends BaseQuoraReport {
  type = 'non_daily';

  level = '';

  quoraFields: Dictionary<string[]> = {
    // allowed fields by the query level
    CAMPAIGN: ['campaignId', 'campaignName', 'status', 'dailyBudget', 'lifetimeBudget'],
    AD_SET: ['adSetId', 'adSetName', 'bidAmount'],
    AD: ['adId', 'adName', 'landingURL'],
  };

  reportLevel(fields: string[]): string {
    for (const level of ['AD', 'AD_SET', 'CAMPAIGN']) {
      if (this.quoraFields[level].filter(f => fields.includes(f)).length > 0) {
        // intersection check
        return level;
      }
    }
    return 'ACCOUNT';
  }

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    // fields might be empty
    config.fields = config.fields ?? ['spend'];

    // level is empty and get value here to support AD AD_SET CAMPAIGN and ACCOUNT levels
    this.level = this.reportLevel(this.buildFields(config));

    return await super.report(account, dateRange, config);
  }

  buildFields(config: QuoraReportDataConfig): string[] {
    return subsetFields(
      this.quoraMetrics.concat(flatArrayList(Object.values(this.quoraFields))),
      config.fields,
      this.quoraRequiredFields
    );
  }

  buildData(data: DataResponse, dateRange: DateRange): DataResponse {
    const report = data.map((datum: any) => {
      datum.date = dateRange.start;

      this.fixCurrencyFields(datum, this.quoraCurrencyFields);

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
    report.extras = data.extras;

    return report;
  }

  queries(account: QuoraAccount) {
    return [];
  }

  reportQueries(account: QuoraAccount) {
    return super.queries(account);
  }
}
