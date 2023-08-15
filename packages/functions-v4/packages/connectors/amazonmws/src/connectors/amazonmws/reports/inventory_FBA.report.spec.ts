import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsInventoryFBAReport} from './inventory_FBA.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSMarketplaceReportConfig} from './_baseLifeTimeReports';
import {testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsInventoryFBAReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let report: AmazonMwsInventoryFBAReport;
  let dateRange: DateRange;
  let config: AmazonMWSMarketplaceReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsInventoryFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory_FBA', marketplace_id: 'ATVPDKIKX0DER'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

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

    const api = new MockAmazonMwsAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/inventoryFbaReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsInventoryFBAReport(), data, {
      type: 'inventory_FBA',
      marketplace_id: 'ATVPDKIKX0DER',
    });
  });

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for inventory fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0].marketplace_name).toEqual('United States');
    expect(res.data[0]).toHaveProperty('product_name');
    expect(regex.test(date)).toBe(true);
  });
});
