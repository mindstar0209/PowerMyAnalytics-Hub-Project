import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyLineItemsReport} from './line_items.report';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyBaseReportConfig} from './_base.report';
import {testShopifyBaseReport} from './_base.report.extend-spec';

describe('ShopifyLineItemsReport', () => {
  let report: ShopifyLineItemsReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new ShopifyLineItemsReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_and_dimensions'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClient {
      async createLineItemsBulkOperation(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'createLineItemsBulkOperation');
    return reportSpy;
  }

  it('report should get async report reference', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  describe('build data', () => {
    it('should have line item id', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].line_item_id).toEqual('10079785105');
      expect(res[0].order_id).toEqual('10079785100');
      expect(res[0].__parentId).not.toBeDefined();
    });

    it('should have line item date', async () => {
      const date = '2022-04-27T22:05:07';
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: date,
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].date).toEqual(date);
    });

    it('should mark only the first line item as order', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
          },
          {
            id: 'gid://shopify/LineItem/10079785106',
            __parentId: 'gid://shopify/Order/10079785100',
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].orders).toEqual(1);
      expect(res[1].orders).toEqual(undefined);
    });

    it("should build line item's product", async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
            product: {
              id: 'gid://shopify/Product/108828309',
              tags: ['Tag1', 'Tag2', 'Tag3'],
            },
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].product).toBeDefined();

      expect(res[0].product.id).toEqual('108828309');
      expect(res[0].product.tags).toEqual('Tag1,Tag2,Tag3');
    });

    it('should build shipping item', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
            deliveryCategory: '',
            originalPriceSet: {
              shopMoney: {
                amount: 5,
              },
            },
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].line_item_shipping).toEqual(5);
      expect(res[0].line_item_total_amount).toEqual(5);
    });

    it('should build free shipping item', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
          {
            id: 'gid://shopify/LineItem/10079785105',
            __parentId: 'gid://shopify/Order/10079785100',
            deliveryCategory: '',
            originalPriceSet: {
              shopMoney: {
                amount: 0,
              },
            },
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].line_item_shipping).toEqual(0);
      expect(res[0].line_item_total_amount).toEqual(0);
    });
  });

  describe('asyncReportData', () => {
    testShopifyBaseReport(
      new ShopifyLineItemsReport(),
      '{"id": "gid://shopify/Order/456", "processedAt": "2022-04-27T22:05:07"}\n{"id": "gid://shopify/LineItem/123", "__parentId": "gid://shopify/Order/456", "product": {"id": "gid://shopify/Product/789"}, "sku": "some-sku"}'
    );
  });
});
