import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainConnector} from '../outbrain.connector';
import {OutbrainPerformancePlatformsReport} from './performance_platforms.report';
import fs from 'fs';
import path from 'path';
import {OutbrainReportDataConfig} from './_base.report';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('OutbrainPerformancePlatformsReport', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: OutbrainPerformancePlatformsReport;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainPerformancePlatformsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'performance_platforms', marketer_id: '98765', conversion_type: ''};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performancePlatformsReport.json'))));
  });

  it('empty account should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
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
    new OutbrainPerformancePlatformsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an padding rows', async () => {
    setupMockReport(() => new DataResponse([]));
    const performancePlatforms = await report.report(account, dateRange, config);

    expect(performancePlatforms.data.find((datum: any) => datum.date === toShortISO(dateRange.start)).toBeTruthy);
    expect(performancePlatforms.data.find((datum: any) => datum.date === toShortISO(dateRange.end)).toBeTruthy);
  });

  it('should get performance platforms report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance_platforms = await report.report(account, dateRange, config);
    console.log('performance_platforms.data[0]', performance_platforms.data[0]);

    expect(performance_platforms.data[0]).toHaveProperty('platform');
    expect(performance_platforms.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performance_platforms.data[0]['custom']).not.toBe('');
    expect(performance_platforms.data[0].campaign_id).toEqual('0035d1e7f0e48625dc656737fefdb2ac82');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse(data, extras));
    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      dateRange,
      {marketer_id: '98765', page: 1000, type: 'performance_platforms', conversion_type: ''},
      'platforms',
      ''
    );
    expect(res.extras).toEqual(extras);
  });
});
