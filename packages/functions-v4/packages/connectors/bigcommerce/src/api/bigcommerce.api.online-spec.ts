import {BigCommerceAPIClient} from './bigcommerce.api';
import {BigCommerceAccount} from '../bigcommerce.account';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('BigCommerce API', () => {
  const account = {
    token: {
      access_token: 'x13wi1fn1xvumtz64d52gn7snzupw2',
      storeId: '793jdx792l',
    },
  } as unknown as BigCommerceAccount;

  let client: BigCommerceAPIClient;
  let dateRange: DateRange;
  // let config = {filter: 'created', page: 1};

  beforeEach(() => {
    client = new BigCommerceAPIClient(account);
  });

  it('should get store information', async () => {
    const resp = await client.store();

    expect(resp).toBeTruthy();
    expect(resp.domain).toEqual('nuvoh2o.com');
    expect(resp.name).toEqual('NuvoH2O');
    expect(resp.admin_email).toEqual('kelly.larsen@nuvoh2o.com');
    expect(resp.timezone.name).toEqual('America/Denver');
    expect(resp.currency).toEqual('USD');
  });

  it('request should fail with invalid storeId', async () => {
    const badClient = new BigCommerceAPIClient({
      token: {access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy', storeId: 'wrong'},
    } as unknown as BigCommerceAccount);

    expect(badClient.store()).rejects.toThrow('404: Not Found');
  });

  it('ordersReport method should work with filter created', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};
    const config = {filter: 'created', page: 1};

    const ordersReportCreated = await client.ordersReport(dateRange, config);

    expect(ordersReportCreated.data).toBeDefined();
  });

  it('should return status 204 in case no more data to retrieve', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};
    const config = {filter: 'created', page: 40000};

    const ordersReportCreated = await client.ordersReport(dateRange, config);

    expect(ordersReportCreated.data).toBeDefined();
  });

  it('ordersReport method should work with filter modified', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};
    const config = {page: 1, filter: 'modified'};

    const ordersReportModified = await client.ordersReport(dateRange, config.page);

    expect(ordersReportModified.data).toBeDefined();
  });

  it('customersReport method should work', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const customersReport = await client.customersReport(dateRange);

    expect(customersReport.data).toBeDefined();
  });

  it('inventoryReport method should work', async () => {
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

    const inventoryReport = await client.inventoryReport(dateRange);

    expect(inventoryReport.data).toBeDefined();
  });
});
