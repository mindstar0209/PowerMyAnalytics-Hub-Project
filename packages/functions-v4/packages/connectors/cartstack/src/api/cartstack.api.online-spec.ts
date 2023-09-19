import {CartStackAPIClient} from './cartstack.api';
import {CartStackAccount} from '../cartstack.account';
import * as httpErrors from 'http-errors';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {yearTime} from '@pma/shared/utils/date/date';

describe('CartStack API', () => {
  const account = {
    // cartstack-k5JcXVtK
    token: {
      api_key: '13a87f88b61faf25f36fa46e9534970c',
      site_id: 'k5JcXVtK',
    },
  } as unknown as CartStackAccount;

  let client: CartStackAPIClient;
  let dateRange: DateRange;
  let instance: any;

  beforeEach(() => {
    client = new CartStackAPIClient(account);
    dateRange = {
      start: new Date(Date.now() - yearTime),
      end: new Date(Date.now()),
    };
  });

  it('request should fail with wrong access token', async () => {
    const badClient = new CartStackAPIClient({
      token: {
        api_key: '123',
        site_id: account.token.siteid,
      },
    } as unknown as CartStackAccount);

    await expect(badClient.me()).rejects.toThrow(
      (instance = new httpErrors.Unauthorized('Invalid Site ID or API Key'))
    );

    expect(instance).toBeInstanceOf(httpErrors.Unauthorized);
  }, 10000);

  it('request should fail with wrong siteid', async () => {
    const badClient = new CartStackAPIClient({
      token: {
        apikey: account.token.apikey,
        siteid: '1234',
      },
    } as unknown as CartStackAccount);

    await expect(badClient.me()).rejects.toThrow(new httpErrors.Unauthorized('Invalid Site ID or API Key'));
  });

  it('should get site URL', async () => {
    const me = await client.me();

    expect(me.data.site['URL']).toEqual('www.hotelsolyluna.com');
    expect(me.data.query['Site ID']).toEqual('k5JcXVtK');
  });

  it('should get sites report', async () => {
    const sites = await client.sitesReport(dateRange);

    expect(sites.data).toBeDefined();
    expect(Array.isArray(sites.data)).toBeTruthy();
  }, 10000);

  it('should get orders report', async () => {
    const orders = await client.ordersReport(dateRange);

    expect(Array.isArray(orders.data)).toBeTruthy();
  }, 50000);
});
