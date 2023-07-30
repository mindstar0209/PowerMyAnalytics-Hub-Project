import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsInventoryReport} from './inventory.report';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';
import {AmazonMwsReportConfig} from './_baseReports';

describe('AmazonMwsInventoryReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMwsAccount;

  let report: AmazonMwsInventoryReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsInventoryReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory', marketplace_id: 'ATVPDKIKX0DER'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/inventoryReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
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
      async listingsMarketplaceReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsMarketplaceReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsInventoryReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              seller_sku: '0550-01001',
              date: '2023-07-11T21:00:00.000Z',
              marketplace_name: 'United States',
              asin: 'B005UQKGZS',
            },
            {
              seller_sku: '1101-05002',
              date: '2023-07-11T21:00:00.000Z',
              marketplace_name: 'United States',
              asin: 'B00N30JS8Y',
            },
          ])
      ),
    'undefined',
    {type: 'inventory', marketplace_id: 'ATVPDKIKX0DER'}
  );

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for inventory report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0].marketplace_name).toEqual('United States');
    expect(res.data[0]).toHaveProperty('asin');
    expect(res.data[0]).toHaveProperty('inventory_quantity');
    expect(res.data[0]).not.toHaveProperty('asin1');
    expect(res.data[0]).not.toHaveProperty('quantity');
    expect(regex.test(date)).toBe(true);
  });

  it('should translate the report', async () => {
    setupMockAsyncReport(
      () =>
        new DataResponse([
          {
            'Título del producto': 'Ouzo Candies - Ibis',
            'item-description': '',
            'listing-id': '0322ZPL4QQL',
            'seller-sku': '0550-01001',
            Precio: '34.2',
            quantity: '1',
            'Fecha de creación': '03/22/2022 08:00:30 PDT',
            asin1: 'B005UQKGZS',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    expect(res.data[0].open_date).toEqual('2022-03-22');
  });

  it('should throw error when return quantity field is no number', async () => {
    data[0]['quantity'] = 'string';
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    await expect(() => report.asyncReportData(account, dateRange, config, '', reportStatus)).rejects.toThrow(
      new Error('quantity should be a number')
    );
  });
});
