import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsInventoryFBAReport} from './inventory_FBA.report';
import {AmazonMwsFeesReportConfig} from './_baseDateInvariantReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

describe('AmazonMwsInventoryFBAReport', () => {
  const account = {
    id: '123456',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMwsAccount;

  let report: AmazonMwsInventoryFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsFeesReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsInventoryFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory_FBA', marketplace_id: 'ATVPDKIKX0DER'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/inventoryFbaReport.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123456', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123456', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
  });

  it('should get en empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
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

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get inventory fba report', async () => {
    setupMockReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0].marketplace_name).toEqual('United States');
    expect(res.data[0]).toHaveProperty('product_name');
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
