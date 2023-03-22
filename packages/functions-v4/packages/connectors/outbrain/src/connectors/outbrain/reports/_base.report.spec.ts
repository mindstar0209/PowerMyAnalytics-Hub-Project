import {outbrainFormulas} from './_base.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainConnector} from '../outbrain.connector';
import {OutbrainPerformanceReport} from './performance.report';
import fs from 'fs';
import path from 'path';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {OutbrainReportDataConfig} from './_base.report';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('OutbrainPerformanceReport', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: OutbrainPerformanceReport;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainPerformanceReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'performance', marketer_id: '98765', conversion_type: ''};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  it('empty account should get empty queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainAPI {
      async performance(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainAPI() as unknown as OutbrainAPIClient;
    jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'performance');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new OutbrainConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new OutbrainPerformanceReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report with padding', async () => {
    setupMockReport(() => new DataResponse([]));

    const performance = await report.report(account, dateRange, config);

    expect(performance.data[0].date).toEqual(toShortISO(dateRange.start));
    expect(performance.data[1].date).toEqual(toShortISO(dateRange.end));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);

    expect(performance.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performance.data[0]).toHaveProperty('custom');
  });

  it('should remove formulas from the report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    outbrainFormulas.map(m => expect(res.data[0]).not.toHaveProperty(m));
  });
});
