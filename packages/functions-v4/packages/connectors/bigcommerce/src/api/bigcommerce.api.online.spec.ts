import {BigCommerceAPIClient} from './bigcommerce.api';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('BigCommerce API', () => {
  const account = {
    token: {
      access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy',
      storeId: 'gl09lwrjk0',
    },
  } as unknown as BigCommerceAccount;

  let client: BigCommerceAPIClient;
  let dateRange: DateRange;
  const config = {page: 1};

  beforeEach(() => {
    client = new BigCommerceAPIClient(account);
  });

  it('should get store information', async () => {
    const resp = await client.store();

    expect(resp).toBeTruthy();
    expect(resp.domain).toEqual('sell-something.mybigcommerce.com');
    expect(resp.name).toEqual('sell something');
    expect(resp.admin_email).toEqual('tgjunkmail@gmail.com');
    expect(resp.timezone.name).toEqual('Europe/Paris');
    expect(resp.currency).toEqual('EUR');
  });

  it('request should fail with invalid storeId', async () => {
    const badClient = new BigCommerceAPIClient({
      token: {access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy', storeId: 'wrong'},
    } as unknown as BigCommerceAccount);

    expect(badClient.store()).rejects.toThrow('404 Not Found');
  });

  it('ordersReport method should work with filter created', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const ordersReportCreated = await client.ordersReport(dateRange, config.page, 'created');

    expect(ordersReportCreated.data).toBeDefined();
  });

  it('ordersReport method should work with filter modified', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const ordersReportModified = await client.ordersReport(dateRange, config.page, 'modified');

    expect(ordersReportModified.data).toBeDefined();
  });

  it('customersReport method should work', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const customersReport = await client.customersReport(dateRange, {
      ...{
        limit: 250,
        page: 1,
      },
    });

    expect(customersReport.data).toBeDefined();
  });

  it('inventoryReport method should work', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const inventoryReport = await client.inventoryReport(dateRange, {
      ...{
        limit: 250,
        page: 1,
      },
    });

    expect(inventoryReport.data).toBeDefined();
  });
});
