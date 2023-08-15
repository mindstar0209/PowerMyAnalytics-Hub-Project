import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsReturnsReport} from './returns.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsReturnsReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMwsReturnsReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsReturnsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns'};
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
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsReturnsReport(), data, {type: 'returns'});
  });

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data for returns report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};
    const regex = /^\d{4}-\d{2}-\d{2}$/;

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).toHaveProperty('Item_name');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
    expect(res.data[0]).toHaveProperty('asin');
    expect(res.data[0]).toHaveProperty('Order_date');
    expect(regex.test(res.data[0].date)).toBe(true);
    expect(regex.test(res.data[0].Order_date)).toBe(true);
  });

  it('should throw error when return quantity field is no number', async () => {
    data[0]['Return quantity'] = 'string';
    setupMockAsyncReport(() => new DataResponse(data));
    const reportStatus = {processingStatus: 'DONE'};

    await expect(() => report.asyncReportData(account, dateRange, config, '', reportStatus)).rejects.toThrow(
      new Error('return quantity should be a number')
    );
  });
});
