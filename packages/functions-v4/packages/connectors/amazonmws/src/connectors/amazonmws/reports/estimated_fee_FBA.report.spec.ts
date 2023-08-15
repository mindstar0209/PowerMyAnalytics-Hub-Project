import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsEstimatedFeeFBAReport} from './estimated_fee_FBA.report';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsEstimatedFeeFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMwsEstimatedFeeFBAReport;
  let dateRange: DateRange;
  let config: ReportDataConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsEstimatedFeeFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'estimated_fee_FBA'};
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
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/ordersReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsEstimatedFeeFBAReport(), data, {type: 'estimated_fee_FBA'});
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

  it('should build data for estimated fee fba report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    const date = res.data[0].date.toISOString();

    expect(res.data[0]).toHaveProperty('product_name');
    expect(regex.test(date)).toBe(true);
  });
});
