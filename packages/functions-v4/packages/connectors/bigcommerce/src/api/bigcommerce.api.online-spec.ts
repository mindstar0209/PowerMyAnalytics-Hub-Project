import {BigCommerceAPIClient} from './bigcommerce.api';
import {BigCommerceAccount} from '../bigcommerce.account';
import {MockedResponse} from '../bigCommerseMockedResponse';

describe('BigCommerce API', () => {
  const account = {
    token: {
      access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy',
      storeId: 'gl09lwrjk0',
    },
  } as unknown as BigCommerceAccount;

  let client: BigCommerceAPIClient;
  const dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

  beforeEach(() => {
    client = new BigCommerceAPIClient(account);
  });

  it('shoud get me', async () => {
    const resp = await client.me();
    expect(resp.data).toBeTruthy();
    expect(resp.data.domain).toEqual(MockedResponse.data.domain);
    expect(resp.data.name).toEqual(MockedResponse.data.name);
    expect(resp.data.email).toEqual(MockedResponse.data.email);
    expect(resp.data.timezone).toEqual(MockedResponse.data.timezone);
    expect(resp.data.currency).toEqual(MockedResponse.data.currency);
  });

  it('should throw exception with bad request', async () => {
    const badClient = new BigCommerceAPIClient({
      token: {access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy', storeId: 'wrong'},
    } as unknown as BigCommerceAccount);

    expect(badClient.me()).rejects.toThrow();
  });

  describe('testing API methods', () => {
    it('ordersReport method should work with filter', async () => {
      expect(
        client.ordersReport(dateRange, {
          ['min_date_' + 'created']: dateRange.start.toISOString(),
          ['max_date_' + 'created']: dateRange.end.toISOString(),
          ...{
            limit: 250,
            page: 1,
          },
        })
      );
      expect(
        client.ordersReport(dateRange, {
          ['min_date_' + 'modified']: dateRange.start.toISOString(),
          ['max_date_' + 'modified']: dateRange.end.toISOString(),
          ...{
            limit: 250,
            page: 1,
          },
        })
      );
    });

    // TODO write tests for customersReport and for Inventory report
  });
});
