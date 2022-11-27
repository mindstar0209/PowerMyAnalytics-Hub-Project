import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyInventoryReportConfig} from './inventory.report';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyOrdersAndDimensionsReport} from './orders_and_dimensions.report';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';

describe('ShopifyOrdersAndDimensionsReport', () => {
  let report: ShopifyOrdersAndDimensionsReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyInventoryReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new ShopifyOrdersAndDimensionsReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'orders_and_dimensions'};
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClient {
      async createOrdersAndDimensionsBulkOperation(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'createOrdersAndDimensionsBulkOperation');
    return reportSpy;
  }

  it('report should get async report reference', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  it('should always get empty report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  describe('build data', () => {
    it('should have order and order dimensions entries', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].orders).toBeDefined();
      expect(res[0].orders_dimensions).toBeDefined();
    });

    it('should build refunds', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
            refunds: [
              {
                id: 'gid://shopify/Refund/10079785105',
                createdAt: '2022-04-28T22:05:07',
              },
            ],
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      const order = res[0];
      const refund = res[1];
      expect(order.orders.order_id).toEqual('10079785100');
      expect(refund.orders.order_id).toEqual('10079785100');
      expect(refund.orders.entity_id).toEqual('10079785100_10079785105');
      expect(refund.orders.date).toEqual('2022-04-28T22:05:07');
    });

    it('should build reset refund', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
            totalShippingPriceSet: {
              shopMoney: {
                amount: 5,
              },
            },
            totalPriceSet: {
              shopMoney: {
                amount: 5,
              },
            },
            refunds: [
              {
                id: 'gid://shopify/Refund/10079785105',
                createdAt: '2022-04-28T22:05:07',
                totalRefundedSet: {
                  shopMoney: {
                    amount: 0,
                  },
                },
              },
            ],
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      const refund = res[1];
      expect(refund.orders.order_shipping_amount).toEqual(-5);
    });

    it('should build reset partial refund', async () => {
      const generator = mapGenerator(
        [
          {
            id: 'gid://shopify/Order/10079785100',
            processedAt: '2022-04-27T22:05:07',
            totalReceivedSet: {
              shopMoney: {
                amount: 5,
              },
            },
            refunds: [
              {
                id: 'gid://shopify/Refund/10079785105',
                createdAt: '2022-04-28T22:05:07',
                totalRefundedSet: {
                  shopMoney: {
                    amount: 0,
                  },
                },
              },
            ],
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      const refund = res[1];
      expect(refund.orders.order_shipping_amount).toEqual(0);
    });
  });
});
