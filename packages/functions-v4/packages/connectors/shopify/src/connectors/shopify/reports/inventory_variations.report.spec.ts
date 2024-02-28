import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {ShopifyInventoryVariationsReport} from './inventory_variations.report';
import {mapGenerator} from '@pma-functions/shared/src/flat-array/flat-array';
import {ShopifyBaseReportConfig} from './_base.report';
import {testShopifyBaseReport} from './_base.report.extend-spec';

describe('ShopifyInventoryVariationsReport', () => {
  let report: ShopifyInventoryVariationsReport;
  let account: ShopifyAccount;
  let dateRange: DateRange;
  let config: ShopifyBaseReportConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new ShopifyInventoryVariationsReport();
    account = {id: '123456'} as unknown as ShopifyAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory_variations'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{shop_id: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockShopifyAPIClient {
      async createInventoryVariationsBulkOperation(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
    jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'createInventoryVariationsBulkOperation');
    return reportSpy;
  }

  it('report should get async report reference', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  describe('build data', () => {
    it('should have product id field', async () => {
      const generator = mapGenerator(
        [{__parentId: 'gid://shopify/Product/108828309', sku: 'some-sku'}],
        (row: any) => row
      );
      const req = await report.buildData(generator);

      const res: any[] = Array.from(req);

      expect(res[0].product_id).toBeDefined();
      expect(res[0].product_id).toEqual('108828309');
      expect(res[0].__parentId).not.toBeDefined();
    });

    it('should have variant title field', async () => {
      const generator = mapGenerator(
        [
          {
            __parentId: 'gid://shopify/Product/108828309',
            title: 'some-title',
            sku: 'some-sku',
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[0].variantTitle).toEqual('some-title');
      expect(res[0].title).not.toBeDefined();
    });

    it('should build location datum', async () => {
      const generator = mapGenerator(
        [
          {
            __parentId: 'gid://shopify/Product/108828309',
            title: 'some-title',
            sku: 'some-sku',
          },
          {
            __parentId: 'gid://shopify/ProductVariant/428998665',
            location: {
              name: 'some-name',
              address: {city: 'some-city', country: 'some-country', province: 'some-province'},
            },
            available: 2,
            quantities: [
              {
                quantity: 2,
              },
            ],
          },
        ],
        (row: any) => row
      );
      const req = await report.buildData(generator);
      const res: any[] = Array.from(req);

      expect(res[1].location.name).toEqual('some-name');
      expect(res[1].on_hand).toEqual(4);
      expect(res[1].location).not.toHaveProperty('__parentId');
    });
  });

  describe('asyncReportData', () => {
    testShopifyBaseReport(
      new ShopifyInventoryVariationsReport(),
      '{"__parentId": "gid://shopify/Product/123", "sku": "some-sku", "date": "2022-04-27T22:05:07"}\n{"__parentId": "gid://shopify/Product/456", "sku": "some-sku-1", "date": "2022-10-27T22:05:07"}'
    );
  });
});
