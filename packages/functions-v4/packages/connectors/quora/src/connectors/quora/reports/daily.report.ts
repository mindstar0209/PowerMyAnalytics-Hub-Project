import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {QuoraAccount} from '../../../quora.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {fixCurrencyFields, quoraConversionTypes, quoraMetrics, quoraRequiredFields} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {QuoraAuth} from '../../../auth/quora.auth';
import fs from 'fs';

export interface QuoraDailyReportConfig extends ReportDataConfig {
  attribution_windows?: string;
  offset?: number;
}

export class QuoraDailyReport extends ConnectorReport<QuoraAccount, QuoraDailyReportConfig> {
  type = 'daily';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraDailyReportConfig) {
    const client = QuoraAuth.getClient(account);

    const fields = subsetFields(quoraMetrics, config.fields, quoraRequiredFields);

    const params: any = {
      level: 'ACCOUNT',
      page: config.page || 0,
      offset: config.page || 0,
      fields: fields.join(','),
      attributionWindows: config.attribution_windows === '' ? 'CLICK_28_DAY,VIEW_1_DAY' : config.attribution_windows,
      conversionTypes: quoraConversionTypes.join(','),
      startDate: toShortISO(dateRange.start),
      endDate: toShortISO(dateRange.end),
      granularity: this === undefined ? 'TOTAL' : 'DAY',
    };

    const request = await client.requestReport(account.id, params);

    fs.writeFileSync('./src/connectors/quora/reports/test-assets/dailyReport.json', JSON.stringify(request));

    const report = request.map((datum: any) => {
      datum.date = datum.startDate || params.startDate;
      delete datum.startDate;
      delete datum.endDate;

      fixCurrencyFields(datum, ['spend']); // only spend available in this report

      return datum;
    });

    return new DataResponse(report, request.extras);
  }

  queries(account: QuoraAccount) {
    const adAccounts = account.accounts ?? [];
    return adAccounts.map(a => ({account_id: a.id, attribution_windows: ''}));
  }
}
