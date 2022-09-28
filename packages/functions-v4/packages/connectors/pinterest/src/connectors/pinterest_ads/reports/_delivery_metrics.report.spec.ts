import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {PinterestAccount} from '../../../pinterest.account';
import {PinterestAdsConnector} from '../pinterest_ads.connector';
import {PinterestAdsDeliveryMetricsReport, PinterestAdsDeliveryMetricsReportConfig} from './_delivery_metrics.report';
import {PinterestAuth} from '../../../auth/pinterest.auth';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {Bucket} from '@google-cloud/storage';

class MockPinterestAdsDeliveryMetricsReport extends PinterestAdsDeliveryMetricsReport {
  type = 'analytics';
  analyticsLevel = 'AD';
}

describe('PinterestAdsDeliveryMetricsReport', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let bucket: Bucket;

  let report: PinterestAdsDeliveryMetricsReport;
  let account: PinterestAccount;
  let dateRange: DateRange;
  let config: PinterestAdsDeliveryMetricsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    bucket = testEnvironment.bucket;
    report = new MockPinterestAdsDeliveryMetricsReport();
    account = {
      id: '123456',
      advertisers: [{id: '123456', name: 'Test Advertiser', currency: 'ILS'}],
    } as unknown as PinterestAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'analytics', advertiser_id: '123', attributions: '', conversion_report_time: ''};
    data = []; // TODO automate
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        advertiser_id: '123456',
        attributions: '',
        conversion_report_time: '',
      },
    ]);
  });

  describe('report', () => {
    function setupMockReport(func: CallableFunction) {
      class MockPinterestAPIClient {
        async asyncDeliveryMetrics(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockPinterestAPIClient() as unknown as PinterestAPIClient;
      jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'asyncDeliveryMetrics');
      return reportSpy;
    }

    const testEnvironment = setupFirebaseTestEnvironment();
    testConnectorReport(
      new PinterestAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
      new MockPinterestAdsDeliveryMetricsReport(),
      () => setupMockReport(() => new DataResponse(data))
    );

    it('report should get async report reference', async () => {
      setupMockReport(() => new AsyncDataResponse('some-token'));

      const res = await report.report(account, dateRange, config);

      expect(res).toEqual(new AsyncDataResponse('some-token'));
    });
  });

  describe('asyncReportStatus', () => {
    function setupMockReport(func: CallableFunction) {
      class MockPinterestAPIClient {
        async asyncRequestStatus(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockPinterestAPIClient() as unknown as PinterestAPIClient;
      jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);

      reportSpy = jest.spyOn(api, 'asyncRequestStatus');
      return reportSpy;
    }

    it('should return "false" if info request failed due to too many requests', async () => {
      setupMockReport(() => {
        throw new httpErrors.TooManyRequests();
      });

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(false);
    });

    it('should raise error if info request failed due to a not "too many requests" error', async () => {
      setupMockReport(() => {
        throw new Error('test');
      });

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');
      await expect(statusPromise).rejects.toThrow(new Error('test'));
    });

    it('should return "false" if info report status is "IN_PROGRESS"', async () => {
      setupMockReport(() => new DataResponse({report_status: 'IN_PROGRESS'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(false);
    });

    it('should return the report info if its status is "FINISHED"', async () => {
      const info = {report_status: 'FINISHED', url: '123'};
      setupMockReport(() => new DataResponse(info));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(info);
    });

    it('should retry the entire report if report info is "FAILED"', async () => {
      setupMockReport(() => new DataResponse({report_status: 'FAILED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');
      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError('report status - FAILED'));
    });

    it('should give a generic error when report info is unknown', async () => {
      setupMockReport(() => new DataResponse({report_status: 'dasdsadasd'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');
      await expect(statusPromise).rejects.toThrow(new Error('Explore report status - dasdsadasd'));
    });
  });

  describe('asyncReportData', () => {
    async function setupMockReport(fileData: string) {
      const file = bucket.file('test-report.json');
      await file.save(fileData);
      return file.publicUrl();
    }

    it('should report the date "edges" when no other data in report', async () => {
      const url = await setupMockReport('[]');
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        report_status: 'FINISHED',
      });
      expect(res).toEqual(new DataResponse([{DATE: '2021-04-27'}, {DATE: '2022-04-27'}]));
    });

    it('should get the correct IDs when they are very very long', async () => {
      const url = await setupMockReport(
        '[[{"CAMPAIGN_ID": 12345678910111213141}, {"CAMPAIGN_ID": 12345678910111213141, "a": 1}]]'
      );
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        report_status: 'FINISHED',
      });
      expect(res).toEqual(
        new DataResponse([
          {DATE: '2021-04-27'},
          {DATE: '2022-04-27'},
          {CAMPAIGN_ID: '12345678910111213141'},
          {CAMPAIGN_ID: '12345678910111213141', a: 1},
        ])
      );
    });

    it('should remove ADVERTISER_ID from the report data', async () => {
      const url = await setupMockReport('[[{"ADVERTISER_ID": 12345678910111213141, "a": 1}]]');
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        report_status: 'FINISHED',
      });
      expect(res).toEqual(new DataResponse([{DATE: '2021-04-27'}, {DATE: '2022-04-27'}, {a: 1}]));
    });

    it('should remove ADVERTISER_ID from the report data', async () => {
      const url = await setupMockReport('[[{"ADVERTISER_ID": 12345678910111213141, "a": 1}]]');
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        report_status: 'FINISHED',
      });
      expect(res).toEqual(new DataResponse([{DATE: '2021-04-27'}, {DATE: '2022-04-27'}, {a: 1}]));
    });

    it('should fix micro dollar values to dollar values', async () => {
      const url = await setupMockReport('[[{"TOTAL_WEB_WATCH_VIDEO_VALUE_IN_MICRO_DOLLAR": 9900000, "a": 1}]]');
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        report_status: 'FINISHED',
      });
      expect(res).toEqual(
        new DataResponse([
          {DATE: '2021-04-27'},
          {DATE: '2022-04-27'},
          {TOTAL_WEB_WATCH_VIDEO_VALUE_IN_MICRO_DOLLAR: 9.9, a: 1},
        ])
      );
    });
  });
});
