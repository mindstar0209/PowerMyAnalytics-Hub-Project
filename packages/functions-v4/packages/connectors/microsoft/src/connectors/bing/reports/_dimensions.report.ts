import {DateRange} from '@pma/shared/interfaces/date-range';
import {MicrosoftAccount} from '../../../microsoft.account';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';
import {BingPerformanceReport, BingPerformanceReportConfig} from './_performance.report';
import {dateInvariantDecorator} from '@pma-functions/connectors-base/src/connector/report/connector.report';

@dateInvariantDecorator
export abstract class BingDimensionsReport extends BingPerformanceReport {
  dataAvailabilityDays = {start: 0, end: Infinity};

  async report(account: MicrosoftAccount, dateRange: DateRange, config: BingPerformanceReportConfig) {
    const client = MicrosoftAuth.getClient(account);
    const fields = this.buildRequestFields(config.fields);

    return client.generateDimensionsReport(config.account, this.reportType, fields);
  }

  buildDatum(datum: any) {
    super.buildDatum(datum);

    // remove Clicks metric from dimensions tables,
    // it was only requested as a required field
    delete datum.Clicks;

    return datum;
  }
}
