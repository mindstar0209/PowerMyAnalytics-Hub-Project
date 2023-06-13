import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {QuoraAccount} from '../../../quora.account';
import {quoraConversionTypes, quoraFields} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {QuoraAuth} from '../../../auth/quora.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface QuoraReportDataConfig extends ReportDataConfig {
  account_id: string;
  attribution_windows?: string;
  offset?: number;
}

export abstract class BaseQuoraReport extends ConnectorReport<QuoraAccount, QuoraReportDataConfig> {
  abstract level: string;

  // quora currencyFields are in local currency, in units of one ten-thousandth of the local base currency
  fixCurrencyFields(datum: any, currencyFields: string[]) {
    currencyFields.forEach(currencyField => {
      if (datum[currencyField]) {
        datum[currencyField] /= 10000;
      }
    });
  }

  reportLevel(fields: string[]): string {
    for (const level of ['AD', 'AD_SET', 'CAMPAIGN']) {
      if (quoraFields[level].filter(f => fields.includes(f)).length > 0) {
        // intersection check
        return level;
      }
    }
    return 'ACCOUNT';
  }

  abstract buildFields(config: QuoraReportDataConfig): string[];

  buildParams(config: QuoraReportDataConfig, fields: string[], dateRange: DateRange): any {
    return {
      level: this.level,
      offset: config.page || config.offset || 0,
      fields: fields.join(','),
      attributionWindows:
        config.attribution_windows === undefined || config.attribution_windows === ''
          ? 'CLICK_28_DAY,VIEW_1_DAY'
          : config.attribution_windows,
      conversionTypes: quoraConversionTypes.join(','),
      startDate: `${toShortISO(dateRange.start)}`,
      endDate: `${toShortISO(dateRange.end)}`,
    };
  }

  abstract buildData(res: DataResponse, dateRange: DateRange): DataResponse;

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    const client = QuoraAuth.getClient(account);
    const fields = this.buildFields(config);
    const params = this.buildParams(config, fields, dateRange);
    const request = await client.requestReport(config.account_id, params);
    const report = this.buildData(request, dateRange);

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
