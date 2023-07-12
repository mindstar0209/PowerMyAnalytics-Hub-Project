import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsOrdersReport} from './orders.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';

describe('AmazonMwsOrdersReport', () => {
  const account = {id: '123456'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsOrdersReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsOrdersReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersReport.json'))));
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsOrdersReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              amazon_order_id: '111-9093152-1473832',
              sku: 'FF-LQFE-ZF3H',
              date: '2023-06-28T23:07:25+00:00',
            },
            {
              amazon_order_id: '114-1783590-9931400',
              sku: 'DV-HTG-DT1-BK',
              date: '2023-06-28T17:03:53+00:00',
            },
          ])
      ),
    'undefined',
    {type: 'orders'}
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

  it('should build data for order report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const mockChildToParentAsin = {
      B00A019X3E: 'B09HQD6H5C',
      B00BKIDX4Q: 'B09FJ29WQK',
    };
    const mock = jest.spyOn(AmazonMwsOrdersReport.prototype, 'getChild');
    mock.mockResolvedValue(mockChildToParentAsin);

    const reportStatus = {processingStatus: 'DONE'};
    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0].parent_asin).toEqual('B09HQD6H5C');
    expect(res.data[1].parent_asin).toEqual(null);
  });
});
