import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {QuoraAccount} from '../../../quora.account';
import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {quoraMetrics, quoraRequiredFields} from '../constants';

export class QuoraDailyReport extends BaseQuoraReport {
  type = 'daily';

  level = 'ACCOUNT';

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildFields(config: QuoraReportDataConfig): string[] {
    return subsetFields(quoraMetrics, config.fields, quoraRequiredFields);
  }

  buildParams(config: QuoraReportDataConfig, fields: string[], dateRange: DateRange) {
    const params = super.buildParams(config, fields, dateRange);

    if (!config.fields || (config.fields && config.fields.includes('date'))) {
      params.granularity = 'DAY'; // if undefined it 'TOTAL'
    }
    return params;
  }

  buildData(data: DataResponse, dateRange: DateRange): DataResponse {
    return data.map((datum: any) => {
      datum.date = datum.startDate ?? dateRange.start;
      delete datum.startDate;
      delete datum.endDate;

      this.fixCurrencyFields(datum, ['spend']); // only spend available in this report

      return datum;
    });
  }

  queries(account: QuoraAccount) {
    const adAccounts = account.accounts ?? [];

    return adAccounts.map(a => ({account_id: a.id, attribution_windows: ''}));
  }

  reportQueries(account: QuoraAccount) {
    return super.reportQueries(account);
  }
}
