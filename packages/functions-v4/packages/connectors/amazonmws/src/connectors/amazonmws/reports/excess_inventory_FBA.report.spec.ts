import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsExcessInventoryFBAReport} from './excess_inventory_FBA.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('AmazonMwsExcessInventoryFBAReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMwsAccount;

  let report: AmazonMwsExcessInventoryFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsExcessInventoryFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory', marketplace_id: 'ATVPDKIKX0DER'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/excessInventoryFbaReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123', marketplace_id: 'ATVPDKIKX0DER'}]);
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
    new AmazonMwsExcessInventoryFBAReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              snapshot_date: '2023-06-26',
              sku: '1167-15003FBA',
              asin: 'B005UQLMSI',
              date: '2023-07-11T21:00:00.000Z',
            },
            {
              snapshot_date: '2023-06-26',
              sku: '2450-01002FBA',
              asin: 'B00J405UN4',
              date: '2023-07-11T21:00:00.000Z',
            },
          ])
      ),
    'undefined',
    {type: 'inventory', marketplace_id: 'ATVPDKIKX0DER'}
  );

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  it('should build data for excess inventory fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).toHaveProperty('marketplace_name');
    expect(res.data[0]).toHaveProperty('inventory_age');
    expect(res.data[0]).toHaveProperty('units_shipped');
    expect(res.data[0]).toHaveProperty('total_quantity_sellable');
  });
});
