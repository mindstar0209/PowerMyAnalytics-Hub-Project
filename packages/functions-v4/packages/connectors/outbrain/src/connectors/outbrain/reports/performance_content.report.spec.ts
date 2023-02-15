import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {OutbrainAccount} from '../../../outbrain.account';
import {OutbrainConnector} from '../outbrain.connector';
import {OutbrainPerformanceContentReport} from './performance_content.report';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {OutbrainAuth} from '../../../auth/outbrain.auth';
import fs from 'fs';
import path from 'path';
import {OutbrainCampaignsReportConfig} from './_base.report';

describe('OutbrainPerformanceContentReport', () => {
  const account = {id: '123456'} as unknown as OutbrainAccount;

  let report: OutbrainPerformanceContentReport;
  let dateRange: DateRange;
  let config: OutbrainCampaignsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainPerformanceContentReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'performance_content', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performance_content.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainAPI {
      async performanceContent(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainAPI() as unknown as OutbrainAPIClient;
    jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'performanceContent');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new OutbrainConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new OutbrainPerformanceContentReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(
      () =>
        new DataResponse({
          results: [],
        })
    );

    const performanceContent = await report.report(account, dateRange, config);

    expect(performanceContent).toEqual(new DataResponse([]));
  });

  it('should get performanceContent report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performanceContent = await report.report(account, dateRange, config);

    expect(performanceContent).toEqual(new DataResponse([]));
  });

  it('should get performanceContent report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performanceContent = await report.report(account, dateRange, config);

    expect(performanceContent.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performanceContent.data[0]['custom']).not.toBe('');
    expect(performanceContent.data[0].campaign_id).toEqual('0035d1e7f0e48625dc656737fefdb2ac82');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
