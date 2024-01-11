import {ShopifyAPIClient} from './shopify.api';
import {ShopifyAccount} from '../shopify.account';
import * as httpErrors from 'http-errors';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AsyncComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('Shopify API', () => {
  // shopify-59352383651
  const account = {
    token: {
      access_token: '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',
      shop_id: 'the-laundress-ny',
    },
  } as unknown as ShopifyAccount;

  let client: ShopifyAPIClient;
  let dateRange: DateRange;

  beforeEach(() => {
    client = new ShopifyAPIClient(account);
    // The tests are running sequentially because we can't request new bulk operation before the previous is completed/canceled
    // Each time we have to cancelBulkOperation, which take a lot of time in case of big dateRange
    // the tests are async, that means they don't return any data, only the link to get the data
    const start = new Date(new Date().setDate(new Date().getDate() - 3));
    dateRange = {start: start, end: new Date()};
  });

  it('request should fail with wrong access token', async () => {
    const badClient = new ShopifyAPIClient({
      token: {
        access_token: 'xyz',
        shop_id: account.token.shop_id,
      },
    } as unknown as ShopifyAccount);
    await expect(badClient.shop()).rejects.toThrow(
      new httpErrors.Unauthorized('[API] Invalid API key or access token (unrecognized login or wrong password)')
    );
  });

  it('request should fail with wrong shop id', async () => {
    const badClient = new ShopifyAPIClient({
      token: {
        access_token: account.token.access_token,
        shop_id: 'xys',
      },
    } as unknown as ShopifyAccount);
    await expect(badClient.shop()).rejects.toThrow(new httpErrors.BadRequest('Not Found'));
  });

  it('should get shop information', async () => {
    const shop = await client.shop();

    expect(shop.id).toEqual(59352383651);
    expect(shop.name).toEqual('The Laundress');

    expect(shop.currency).toEqual('USD');
    expect(shop.iana_timezone).toEqual('America/New_York');

    expect(shop.plan_name).toBeDefined();
  });

  it('should get orders', async () => {
    const orders = await client.ordersRequest(dateRange);

    expect(orders).toBeDefined();
  }, 100000);

  it('should create orders and dimensions bulk operation', async () => {
    const bulk = await client.createOrdersDimensionsBulkOperation(dateRange);

    expect(bulk.extras).toBeDefined();
    expect(bulk.extras.length).toBeGreaterThan(0);
    expect(bulk.extras[0]).toBeInstanceOf(AsyncComplexResponse);

    const bulkId = (bulk.extras[0] as AsyncComplexResponse).data;
    await client.cancelBulkOperation(bulkId);

    expect(bulkId).toBeDefined();
  }, 120000); // must set long timeout because canceling the job is taking a lot of time

  it('should create line items bulk operation', async () => {
    const spy = jest.spyOn(client, 'createOrdersBulkOperation');

    const bulk = await client.createLineItemsBulkOperation(dateRange);

    const innerQuery = spy.mock.calls[0][1];
    expect(innerQuery.includes('product')).toBeTruthy();
    expect(innerQuery.includes('sku')).toBeTruthy();

    expect(bulk.extras).toBeDefined();
    expect(bulk.extras.length).toBeGreaterThan(0);
    expect(bulk.extras[0]).toBeInstanceOf(AsyncComplexResponse);

    const bulkId = (bulk.extras[0] as AsyncComplexResponse).data;
    await client.cancelBulkOperation(bulkId);

    expect(bulkId).toBeDefined();
  }, 120000);

  it('should create inventory bulk operation', async () => {
    const bulk = await client.createInventoryBulkOperation();

    expect(bulk.extras).toBeDefined();
    expect(bulk.extras.length).toBeGreaterThan(0);
    expect(bulk.extras[0]).toBeInstanceOf(AsyncComplexResponse);

    const bulkId = (bulk.extras[0] as AsyncComplexResponse).data;
    await client.cancelBulkOperation(bulkId);

    expect(bulkId).toBeDefined();
  }, 60000);

  it('should create inventory variations bulk operation', async () => {
    const spy = jest.spyOn(client, 'createProductsBulkOperation');

    const bulk = await client.createInventoryVariationsBulkOperation();

    const innerQuery = spy.mock.calls[0][0];
    expect(innerQuery.includes('sku')).toBeTruthy();

    expect(bulk.extras).toBeDefined();
    expect(bulk.extras.length).toBeGreaterThan(0);
    expect(bulk.extras[0]).toBeInstanceOf(AsyncComplexResponse);

    const bulkId = (bulk.extras[0] as AsyncComplexResponse).data;
    await client.cancelBulkOperation(bulkId);

    expect(bulkId).toBeDefined();
  }, 60000);
});
