import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSInventoryFBAReport} from './inventory_FBA.report';
import fs from 'fs';
import path from 'path';
import {setupMockAsyncReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';
import {AmazonMWSByMarketplaceReportConfig} from './util';

describe('AmazonMWSInventoryFBAReport', () => {
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let report: AmazonMWSInventoryFBAReport;
  let dateRange: DateRange;
  let config: AmazonMWSByMarketplaceReportConfig;
  let data: any[];
  const reportInfo = 'mock';

  beforeEach(() => {
    report = new AmazonMWSInventoryFBAReport();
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

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/inventoryFbaReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSInventoryFBAReport(), data, {
      type: 'inventory_FBA',
      marketplace_id: 'ATVPDKIKX0DER',
    });
  });

  it('should get empty queries when account is not FBA account', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  it('should get empty report', async () => {
    setupMockAsyncReportDownload(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'CANCELLED'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockAsyncReportDownload(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0].marketplace_name).toEqual('United States');
    expect(res.data[0]).toHaveProperty('product_name');
  });
});
