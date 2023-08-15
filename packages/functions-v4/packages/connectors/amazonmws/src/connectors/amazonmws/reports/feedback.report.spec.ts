import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMwsFeedbackReport} from './feedback.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {testAmazonMWSBaseReport} from './_baseReports.spec';

describe('AmazonMwsFeedbackReport', () => {
  const account = {id: '123', marketplace: 'ATVPDKIKX0DER'} as unknown as AmazonMWSAccount;

  let report: AmazonMwsFeedbackReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsFeedbackReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'feedback'};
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
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/feedbackReport.json'))));
    testAmazonMWSBaseReport(account, new AmazonMwsFeedbackReport(), data, {type: 'feedback'});
  });

  it('should get empty report', async () => {
    setupMockAsyncReport(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};
    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should translate and fix the data in report', async () => {
    setupMockAsyncReport(
      () =>
        new DataResponse([
          {
            日付: '6.28.23',
          },
        ])
    );
    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);
    expect(res.data[0].date).toEqual('2023-06-28');
  });

  it('should build data for feedback report', async () => {
    setupMockAsyncReport(() => new DataResponse(data));

    const reportStatus = {processingStatus: 'DONE'};
    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).not.toHaveProperty('Date');
    expect(res.data[0].date).toEqual('2023-06-28');
    expect(res.data[0]).not.toHaveProperty('Order ID');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
  });
});
