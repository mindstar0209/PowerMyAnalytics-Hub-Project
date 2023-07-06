import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {QuoraAccount} from '../../../quora.account';
import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';

export class QuoraDailyReport extends BaseQuoraReport {
  type = 'daily';

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig) {
    return super.report(account, dateRange, config);
  }

  buildParams(config: QuoraReportDataConfig, dateRange: DateRange) {
    const params = super.buildParams(config, dateRange);

    if (!config.fields || (config.fields && config.fields.includes('date'))) {
      params.granularity = 'DAY'; // if undefined it 'TOTAL'
    }

    params.fields = subsetFields(this.quoraMetrics, config.fields, this.quoraRequiredFields).join(',');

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
}
