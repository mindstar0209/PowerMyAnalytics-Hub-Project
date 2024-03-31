import {ShopifyBaseReport, ShopifyBaseReportConfig} from './_base.report';
import {DataResponse, DateSplitComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyAccount} from '../../../shopify.account';
import * as httpErrors from 'http-errors';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {Bucket} from '@google-cloud/storage';
import {setupMockReport, setupMockReportURL} from './_base.report.extend-spec';
import {asyncGeneratorToArray, mapAsyncGenerator} from '@pma/shared/utils/generator/generator';

class MockShopifyBaseReport extends ShopifyBaseReport {
  type = 'mock';

  buildData(res: AsyncGenerator) {
    return mapAsyncGenerator(res, (datum: any) => {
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
  let config: ShopifyBaseReportConfig;

  beforeAll(() => {
    bucket = testEnvironment.bucket;
  });

  beforeEach(() => {
    report = new MockShopifyBaseReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
  });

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
      setupMockReport(() => ({status: 'RUNNING'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(false);
    });

    it('should return the report info if its status is "COMPLETED"', async () => {
      setupMockReport(() => ({status: 'COMPLETED', url: '123'}));

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status.url).toBeDefined();
      expect(status.url).toEqual('123');
    });

    it('should throw internal server error if report status is "CANCELLED"', async () => {
      setupMockReport(() => ({status: 'CANCELLED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new httpErrors.InternalServerError('Report Cancelled'));
    });

    it('should throw internal server error if report status is "CANCELED"', async () => {
      setupMockReport(() => ({status: 'CANCELED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new httpErrors.InternalServerError('Report Cancelled'));
    });

    it('should throw try again soon error if report status is "FAILED" and can split the date range', async () => {
      setupMockReport(() => ({status: 'FAILED'}));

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
      setupMockReport(() => ({status: 'FAILED'}));

      dateRange = {start: new Date('2022-04-27'), end: new Date('2022-04-27')};
      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError());
    });

    it('should throw try again soon error if report status is "EXPIRED"', async () => {
      setupMockReport(() => ({status: 'EXPIRED'}));

      const statusPromise = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(statusPromise).rejects.toThrow(new TryAgainSoonResetAuxiliaryError());
    });
  });

  describe('asyncReportData', () => {
    it('should download the report and apply build data changes', async () => {
      const url = await setupMockReportURL(bucket, '{"product_id": "123"}\n{"product_id": "456"}'); // JSONL file
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        url,
        status: 'COMPLETED',
      });

      const data = await asyncGeneratorToArray(res.data);
      expect(data.map((datum: any) => datum.product_id)).toEqual(['123', '456']);
      expect(data.every((datum: any) => datum.test_field === 'some-token')).toBeTruthy();
    });

    it('should not try to download an empty report', async () => {
      const res = await report.asyncReportData(account, dateRange, config, 'some-token', {
        status: 'COMPLETED',
      });

      expect(res).toEqual(new DataResponse([]));
    });
  });
});
