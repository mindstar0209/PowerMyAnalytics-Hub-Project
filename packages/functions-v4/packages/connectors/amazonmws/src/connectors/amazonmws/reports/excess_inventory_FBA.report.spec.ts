import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsExcessInventoryFBAReport} from './excess_inventory_FBA.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

describe('AmazonMwsExcessInventoryFBAReport', () => {
  const account = {
    id: '123456',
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
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456', marketplace_id: 'ATVPDKIKX0DER'}]);
  });

  it('should get empty queries', async () => {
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

  it('should build data for excess inventory fba report', async () => {
    setupMockReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0]).toHaveProperty('product_name');
    expect(regex.test(date)).toBe(true);
  });
});
