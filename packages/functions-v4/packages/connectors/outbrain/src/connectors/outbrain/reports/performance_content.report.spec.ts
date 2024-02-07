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
import {OutbrainReportDataConfig} from './_base.report';

describe('OutbrainPerformanceContentReport', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: OutbrainPerformanceContentReport;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new OutbrainPerformanceContentReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'performance_content', marketer_id: '98765', conversion_type: ''};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceContentReport.json'))));
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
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
    new OutbrainConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new OutbrainPerformanceContentReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const performanceContent = await report.report(account, dateRange, config);

    expect(performanceContent).toEqual(new DataResponse([]));
  });

  it('should get performance content report', async () => {
    setupMockReport(() => new DataResponse(data));

    const performanceContent = await report.report(account, dateRange, config);

    expect(performanceContent.data[0].promoted_link).not.toHaveProperty('imageMetadata');
    expect(performanceContent.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performanceContent.data[0]).toHaveProperty('promoted_link_text');
    expect(performanceContent.data[0]).toHaveProperty('promoted_link_cachedImageUrl');
    expect(performanceContent.data[0]['custom']).not.toBe('');
    expect(performanceContent.data[0].campaign_id).toEqual('00feb2b2ea3f64b287eb9fb67017453fd3');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(dateRange, {
      conversion_type: '',
      marketer_id: '98765',
      page: 1000,
      type: 'performance_content',
    });

    expect(res).toEqual(new DataResponse([], extras));
  });
});
