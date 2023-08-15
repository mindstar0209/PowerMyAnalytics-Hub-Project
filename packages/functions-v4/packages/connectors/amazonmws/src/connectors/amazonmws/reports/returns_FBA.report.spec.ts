import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsReturnsFBAReport} from './returns_FBA.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsReturnsFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMwsReturnsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsReturnsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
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
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsReturnsFBAReport(), data, {type: 'returns_FBA'});
  });

  it('should get empty queries', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    expect(res.data[0]).toHaveProperty('product_name');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0]).toHaveProperty('quantity_returned_FBA');
    expect(res.data[0]).not.toHaveProperty('order_id');
    expect(res.data[0]).not.toHaveProperty('return_date');
    expect(res.data[0]).not.toHaveProperty('quantity');
    expect(res.data[0].reason).toEqual('misordered');
  });
});
