import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyInventoryReport} from './inventory.report';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyBaseReportConfig} from './_base.report';
import {testShopifyBaseReport} from './_base.report.extend-spec';
import {arrayToAsyncGenerator, asyncGeneratorToArray} from '@pma/shared/utils/generator/generator';

describe('ShopifyInventoryReport', () => {
  let report: ShopifyInventoryReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new ShopifyInventoryReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClient {
      async createInventoryBulkOperation(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'createInventoryBulkOperation');
    return reportSpy;
  }

  it('report should get async report reference', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  describe('build data', () => {
    it('should have product id and tags fields', async () => {
      const generator = arrayToAsyncGenerator([{id: 'gid://shopify/Product/108828309', tags: ['tag1', 'tag2']}]);
      const req = report.buildData(generator);
      const res: any[] = await asyncGeneratorToArray(req);

      expect(res[0].product_id).toBeDefined();
      expect(res[0].product_id).toEqual('108828309');
      expect(res[0].product_tags).toEqual('tag1, tag2');
    });
  });

  describe('asyncReportData', () => {
    testShopifyBaseReport(
      new ShopifyInventoryReport(),
      '{"id": "gid://shopify/Product/123", "date": "2022-04-27T22:05:07", "tags": ["tag1"]}\n{"id": "gid://shopify/Product/456", "date": "2022-10-27T22:05:07", "tags": ["tag2"]}',
    );
  });
});
