import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeReport} from './estimated_fee.report';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {AmazonMwsEstimatedFeeReportConfig} from './_baseLifeTimeReports';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';

describe('AmazonMwsEstimatedFeeReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMwsAccount;

  let report: AmazonMwsEstimatedFeeReport;
  let dateRange: DateRange;
  let config: AmazonMwsEstimatedFeeReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsEstimatedFeeReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'estimated_fee', marketplace_id: 'ATVPDKIKX0DER'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/estimatedFeeReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsEstimatedFeeReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              seller_sku: '0550-01001',
              asin: null,
              item_name: 'Ouzo Candies - Ibis',
              date: '2023-07-11T21:00:00.000Z',
              marketplace_name: 'United States',
            },
            {
              seller_sku: '1050-03003',
              asin: 'B00U9VQL6C',
              item_name: 'Greek Mountain Tea',
              date: '2023-07-11T21:00:00.000Z',
              marketplace_name: 'United States',
            },
          ])
      ),
    'undefined',
    {type: 'estimated_fee', marketplace_id: 'ATVPDKIKX0DER'}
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
      async listingsMarketplaceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsMarketplaceReport');
    return reportSpy;
  }

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for estimated fee report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0]).toHaveProperty('seller_sku');
    expect(res.data[0].asin).toEqual(null);
    expect(regex.test(date)).toBe(true);
  });
});
