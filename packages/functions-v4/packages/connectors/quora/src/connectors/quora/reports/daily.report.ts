import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {QuoraAccount} from '../../../quora.account';
import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';

export class QuoraDailyReport extends BaseQuoraReport {
  type = 'daily';

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    return await super.report(account, dateRange, config);
  }

  buildFields(config: QuoraReportDataConfig): string[] {
    return subsetFields(this.quoraMetrics, config.fields, this.quoraRequiredFields);
  }

  buildParams(config: QuoraReportDataConfig, fields: string[], dateRange: DateRange) {
    const params = super.buildParams(config, fields, dateRange);

    if (!config.fields || (config.fields && config.fields.includes('date'))) {
      params.granularity = 'DAY'; // if undefined it 'TOTAL'
    }
    return params;
  }

  buildData(data: DataResponse, dateRange: DateRange): DataResponse {
    const report = data.map((datum: any) => {
      datum.date = datum.startDate ?? dateRange.start;
      delete datum.startDate;
      delete datum.endDate;

      this.fixCurrencyFields(datum, ['spend']); // only spend available in this report

      return datum;
    });

    report.extras = data.extras;

    return report;
  }
}
