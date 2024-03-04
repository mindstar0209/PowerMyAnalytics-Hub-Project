import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {AmazonMWSSalesAndTrafficByAsin} from './sales_and_traffic_by_asin.report';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import fs from 'fs';
import path from 'path';
import {setupMockReportDownload, testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMWSSalesAndTrafficByAsin', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let dateRange: DateRange;
  let config: AmazonMWSByMarketplaceReportConfig;
  let data: any[];
  const reportInfo = 'mock';
  let report: AmazonMWSSalesAndTrafficByAsin;
  beforeEach(async () => {
    report = new AmazonMWSSalesAndTrafficByAsin(testEnvironment.storage);
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
    config = {type: 'mock', marketplace_id: 'A1AM78C64UM0Y8'};
    console.log('ronen2');
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);
    expect(queries).toEqual([
      {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
  });

  describe('asyncReportData', () => {
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
    testAmazonMWSBaseReport(account, new AmazonMWSSalesAndTrafficByAsin(testEnvironment.storage), data);
  });

  it('should get empty report', async () => {
    setupMockReportDownload(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReportDownload(() => new DataResponse(data));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).toHaveProperty('parent_asin');
    expect(res.data[0]).toHaveProperty('asin');
    expect(res.data[0]).not.toHaveProperty('parentAsin');
    expect(res.data[0]).not.toHaveProperty('childAsin');
    expect(res.data[0].salesByAsin).not.toHaveProperty('orderedProductSales');
  });
});
