import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TaboolaAccount} from '../../../taboola.account';
import {TaboolaConnector} from '../taboola.connector';
import {TaboolaSummaryAudienceReport, TaboolaSummaryAudienceReportConfig} from './summary_audience.report';

describe('TaboolaSummaryAudienceReport', () => {
  const account = {id: '123456'} as unknown as TaboolaAccount;

  let report: TaboolaSummaryAudienceReport;
  let dateRange: DateRange;
  let config: TaboolaSummaryAudienceReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new TaboolaSummaryAudienceReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'summary_audience'};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    // TODO: setup a mock response, spyOn the request or API method
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TaboolaConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new TaboolaSummaryAudienceReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
