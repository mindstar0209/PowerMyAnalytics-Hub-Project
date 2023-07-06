import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsReturnsFBAReport} from './returns_FBA.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

describe('AmazonMwsReturnsFBAReport', () => {
  const account = {id: '123456'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsReturnsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsReturnsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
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

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual([]);
  });

  it('should get return fba report', async () => {
    setupMockReport(() => new DataResponse(data));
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

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });
});
