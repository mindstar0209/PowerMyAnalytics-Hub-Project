import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReturnsFBAReport} from './returns_FBA.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('AmazonMwsReturnsFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsReturnsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsReturnsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsReturnsFBAReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              sku: '191793348957',
              asin: 'B00L2H3B1U',
              date: '2023-06-28T17:39:38+05:30',
            },
            {
              sku: '191793291338',
              asin: 'B01GUL14PM',
              date: '2023-06-28T17:17:49+05:30',
            },
          ])
      ),
    'undefined',
    {type: 'returns_FBA'}
  );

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

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    expect(res.data[0]).toHaveProperty('product_name');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0]).toHaveProperty('quantity_returned_FBA');
    expect(res.data[0]).not.toHaveProperty('order_id');
    expect(res.data[0]).not.toHaveProperty('return_date');
    expect(res.data[0]).not.toHaveProperty('quantity');
    expect(res.data[0].reason).toEqual('misordered');
  });
});
