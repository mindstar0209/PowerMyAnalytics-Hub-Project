import {ShopifyBaseReport} from './_base.report';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {DataResponse, DateSplitComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyInventoryReportConfig} from './inventory.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAccount} from '../../../shopify.account';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {Bucket} from '@google-cloud/storage';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {ShopifyConnector} from '../shopify.connector';

// import {ShopifyBaseReport} from './_base.report';

class MockShopifyBaseReport extends ShopifyBaseReport {
  type = 'inventory';

  buildData(res: Generator): Generator {
    return mapGenerator(res, (datum: any) => {
      datum.test_field = 'some-token';
      return datum;
    });
  }
}

describe('ShopifyBaseReport', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let bucket: Bucket;

  let report: ShopifyBaseReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyInventoryReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeAll(() => {
    bucket = testEnvironment.bucket;
  });

  beforeEach(() => {
    report = new MockShopifyBaseReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClient {
      async asyncRequestStatus(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'asyncRequestStatus');
    return reportSpy;
  }

  it('should extract id from gid', async () => {
    const id = report.extractId('gid://shopify/BulkOperation/338607341635');

    expect(id).toEqual('338607341635');
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  describe('asyncReportStatus', () => {
    it('should return "false" if report status is "RUNNING"', async () => {
      setupMockReport(() => new DataResponse({status: 'RUNNING'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(false);
    });

    it('should return the report info if its status is "COMPLETED"', async () => {
      const info = {status: 'COMPLETED', url: '123'};
      setupMockReport(() => new DataResponse(info));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status.url).toBeDefined();
      expect(status.url).toEqual('123');
    });

    it('should throw internal server error if report status is "CANCELLED"', async () => {
      setupMockReport(() => new DataResponse({status: 'CANCELLED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new httpErrors.InternalServerError('Report Cancelled'));
    });

    it('should throw internal server error if report status is "CANCELED"', async () => {
      setupMockReport(() => new DataResponse({status: 'CANCELED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new httpErrors.InternalServerError('Report Cancelled'));
    });

    it('should throw try again soon error if report status is "FAILED" and can split the date range', async () => {
      setupMockReport(() => new DataResponse({status: 'FAILED'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      const dateSplit = [
        {
          end: dateRange.end,
          resetAsync: true,
          start: new Date('2021-10-27'),
        },
        {end: new Date('2021-10-26'), resetAsync: true, start: dateRange.start},
      ];
      await expect(status).toEqual(new DataResponse([], dateSplit as DateSplitComplexResponse[]));
    });

    it('should throw try again soon error if report status is "FAILED" and cannot split the date range', async () => {
      setupMockReport(() => new DataResponse({status: 'FAILED'}));

      dateRange = {start: new Date('2022-04-27'), end: new Date('2022-04-27')};
      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError());
    });

    it('should throw try again soon error if report status is "EXPIRED"', async () => {
      setupMockReport(() => new DataResponse({status: 'EXPIRED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError());
    });
  });

  async function setupMockReportURL(fileData: string) {
    const file = bucket.file('shopify-test-report.json'); // TODO maybe should be dynamic file name
    await file.save(fileData);
    return file.publicUrl();
  }

  describe('asyncReportData', () => {
    it('should download the report and apply build data changes', async () => {
      const url = await setupMockReportURL('{"product_id": "123"}\n{"product_id": "456"}'); // JSONL file
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        status: 'COMPLETED',
      });

      const data = Array.from(res.data); // data is Generator
      expect(data.map((datum: any) => datum.product_id)).toEqual(['123', '456']);
      expect(data.every((datum: any) => datum.test_field === 'some-token')).toBeTruthy();
    });

    it('should not try to download an empty report', async () => {
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        status: 'COMPLETED',
      });

      expect(res).toEqual(new DataResponse([]));
    });

    const testEnvironment = setupFirebaseTestEnvironment();
    testConnectorReport(
      new ShopifyConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
      new MockShopifyBaseReport(),
      () =>
        setupMockReport(async () => {
          const url = await setupMockReportURL(
            '{"product_id": "123", "date": "2022-04-27T22:05:07"}\n{"product_id": "456", "date": "2022-10-13T22:05:07"}'
          );
          return new DataResponse({url, status: 'COMPLETED'});
        }),
      'date'
    );
  });
});
