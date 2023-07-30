import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeFBAReport} from './estimated_fee_FBA.report';
import {AmazonMwsEstimatedFeeReportConfig} from './_baseLifeTimeReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';

describe('AmazonMwsEstimatedFeeFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsEstimatedFeeFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsEstimatedFeeReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsEstimatedFeeFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'estimated_fee_FBA'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsEstimatedFeeFBAReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              amazon_order_id: '113-4836868-1338606',
              sku: '2853-02007',
              asin: 'B00A019X3E',
              date: '2023-07-11T21:00:00.000Z',
            },
            {
              amazon_order_id: '113-0888274-1664269',
              sku: '1050-03003',
              asin: 'B00U9VQL6C',
              date: '2023-07-11T21:00:00.000Z',
            },
          ])
      ),
    'undefined',
    {type: 'estimated_fee_FBA'}
  );

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  function setupMockAsyncReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async listingsReports(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsReports');
    return reportSpy;
  }

  it('should throw error when config type is wrong', async () => {
    config.type = 'mock';
    await expect(() => report.report(account, dateRange, config)).rejects.toThrow(
      `Report type: '${config.type}' is unknown`
    );
  });

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for estimated fee fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0]).toHaveProperty('product_name');
    expect(regex.test(date)).toBe(true);
  });
});
