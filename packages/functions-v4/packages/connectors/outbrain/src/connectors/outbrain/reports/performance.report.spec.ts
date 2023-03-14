import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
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
import {outbrainFormulas} from '../constants';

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
    config = {type: 'performance', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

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

  it('should get an padding rows', async () => {
    setupMockReport(() => new DataResponse([]));

    const performance = await report.report(account, dateRange, config);

    expect(performance.data.at(0).date).toEqual(dateRange.end);
    expect(performance.data.at(-1).date).toEqual(dateRange.start);
  });

  it('should get performance report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);

    expect(performance.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performance.data[0]['custom']).not.toBe('');
    expect(performance.data[0].campaign_id).toEqual('0035d1e7f0e48625dc656737fefdb2ac82');
  });

  it('should prevent live request for yesterday report', async () => {
    const yesterday = new Date().setDate(new Date().getDate() - 1);
    dateRange = {start: new Date(yesterday), end: new Date(yesterday)};
    config.fields = ['impressions'];

    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);
    expect(performance.data).toEqual([]);
  });

  it('should prevent live request for today report', async () => {
    dateRange = {start: new Date(), end: new Date()};
    config.fields = ['impressions'];

    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);
    expect(performance.data).toEqual([]);
  });

  it('should removing formulas from the report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);

    outbrainFormulas.map(m => expect(performance.data[0]).not.toHaveProperty(m));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    //need to send date like in the test should get empty report
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      dateRange,
      {marketer_id: '008f6230638b4aa8315225cad9f80734ac', page: 1000, type: 'performance'},
      'periodic',
      {breakdown: 'daily'}
    );

    expect(res.extras).toEqual([]);
  });
});
