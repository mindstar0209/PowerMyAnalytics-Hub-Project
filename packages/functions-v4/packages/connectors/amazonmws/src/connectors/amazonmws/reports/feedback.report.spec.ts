import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsFeedbackReport} from './feedback.report';
import {AmazonMwsReportConfig} from './_baseReports';
import fs from 'fs';
import path from 'path';
import {AmazonMwsAPIClient} from '../../../api/amazonmws.api';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMwsConnector} from '../amazonmws.connector';

describe('AmazonMwsFeedbackReport', () => {
  const account = {id: '123', marketplace: 'ATVPDKIKX0DER'} as unknown as AmazonMwsAccount;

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

  function setupMockAsyncReport(func: CallableFunction) {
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

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMwsAPI {
      async listingsReports(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMwsAPI() as unknown as AmazonMwsAPIClient;
    jest.spyOn(AmazonMwsAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'listingsReports');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new AmazonMwsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new AmazonMwsFeedbackReport(),
    () =>
      setupMockReport(
        () =>
          new DataResponse([
            {
              Rating: '1',
              Comments: 'Way Way Way too small and cuts off circulation',
              Response: '',
              Rater_Email: 'no-reply@amazon.com',
              amazon_order_id: '111-1419450-8551464',
              date: '2023-06-28',
            },
          ])
      ),
    'undefined',
    {type: 'feedback'}
  );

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
