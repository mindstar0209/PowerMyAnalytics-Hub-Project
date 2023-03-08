import {BigCommerceAPIClient} from './bigcommerce.api';
import {BigCommerceAccount} from '../bigcommerce.account';
// import * as httpErrors from "http-errors";

describe('BigCommerce API', () => {
  const account = {
    token: {
      access_token: 'x13wi1fn1xvumtz64d52gn7snzupw2',
      storeId: '793jdx792l',
    },
  } as unknown as BigCommerceAccount;

  let client: BigCommerceAPIClient;
  const dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};

  beforeEach(() => {
    client = new BigCommerceAPIClient(account);
  });

  it('request should fail with invalid storeId', async () => {
    const badClient = new BigCommerceAPIClient({
      token: {access_token: 'm3oxyxl9a27qv65cxlqv7z5d01g1gzy', storeId: 'wrong'},
    } as unknown as BigCommerceAccount);

    expect(badClient.store()).rejects.toThrow('404: Not Found');
  });

  it('should get store information', async () => {
    const res = await client.store();

    expect(res).toBeTruthy();
    expect(res.domain).toEqual('nuvoh2o.com');
    expect(res.name).toEqual('NuvoH2O');
    expect(res.admin_email).toEqual('kelly.larsen@nuvoh2o.com');
    expect(res.timezone.name).toEqual('America/Denver');
    expect(res.currency).toEqual('USD');
  }, 10000);

  it('should get orders report with filter created', async () => {
    const config = {page: undefined, filter: 'created'};

    const report = await client.ordersReport(dateRange, config);

    expect(report.data.length).toBeGreaterThan(0);
  });

  it('should return status 204 in case no more data to retrieve', async () => {
    const config = {filter: 'created', page: 40000};

    const report = await client.ordersReport(dateRange, config);

    expect(report.data.length).toBe(0);
  });

  it('should get orders report with filter modified', async () => {
    const config = {page: undefined, filter: 'modified'};

    const report = await client.ordersReport(dateRange, config);

    expect(report.data.length).toBeGreaterThan(0);
  });

  it('should get customers report', async () => {
    const report = await client.customersReport(dateRange);

    expect(report.data.length).toBeGreaterThan(0);
  });

  it('should get only 1 extras in customers report', async () => {
    const report = await client.customersReport(dateRange);
    expect(report.extras?.length).toBe(1);
    expect(report.data.length).toBeGreaterThan(0);
  });

  it('should get inventory report', async () => {
    const report = await client.inventoryReport(dateRange);

    expect(report.data.length).toBeGreaterThan(0);
  });

  it('should only get 1 extras in inventory report', async () => {
    const report = await client.inventoryReport(dateRange, 1);
    expect(report.extras?.length).toBe(1);

    expect(report.data.length).toBeGreaterThan(0);
  });
});
