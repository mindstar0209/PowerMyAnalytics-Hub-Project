import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsFeedbackReport} from './feedback.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

describe('AmazonMwsFeedbackReport', () => {
  const account = {id: '123456', marketplace: 'ATVPDKIKX0DER'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsFeedbackReport;
  let dateRange: DateRange;
  let config: AmazonMwsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new AmazonMwsFeedbackReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'feedback'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/feedbackReport.json'))));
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

  it('should get empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};
    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should translate and fix the data in report', async () => {
    setupMockReport(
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
    setupMockReport(() => new DataResponse(data));

    const reportStatus = {processingStatus: 'DONE'};
    const res = await report.asyncReportData(account, dateRange, config, '', reportStatus);

    expect(res.data[0]).not.toHaveProperty('Date');
    expect(res.data[0].date).toEqual('2023-06-28');
    expect(res.data[0]).not.toHaveProperty('Order ID');
    expect(res.data[0]).toHaveProperty('amazon_order_id');
  });
});
