import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {AmazonMWSSalesAndTrafficByAsin} from './sales_and_traffic_by_asin.report';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {AmazonMWSOrdersReport} from './orders.report';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';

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
  });

  const reportStatus = {processingStatus: 'DONE'};

  function setupMockReportDownload(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    jest.spyOn(AmazonMWSOrdersReport.prototype, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
    jest.spyOn(AmazonMWSOrdersReport.prototype, 'asyncReportStatus').mockResolvedValue(reportStatus);
    const reportSpy: jest.SpyInstance = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  testConnectorReport(
    account,
    new AmazonMWSConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new AmazonMWSSalesAndTrafficByAsin(testEnvironment.storage),
    () => setupMockReportDownload(() => new DataResponse(data))
  );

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

  // describe('asyncReportData', () => {
  //   data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
  //   testAmazonMWSBaseReport(account, new AmazonMWSSalesAndTrafficByAsin(testEnvironment.storage), data);
  // });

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
