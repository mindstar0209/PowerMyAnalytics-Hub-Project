import {ShipStationAPIClient} from './shipstation.api';
import {ShipStationAccount} from '../shipstation.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {dayTime} from '@pma/shared/utils/date/date';

describe('ShipStation API', () => {
  let dateRange: DateRange;

  const account = {
    // shipstation-66344c20-3f4d-40e7-a0e5-d5cdfc93e013
    token: {
      authorization: 'YzFlZjljMGQ4YWJjNDU3OTk4YTBlMzI3YTJkN2Q5Y2E6MGFlNzNjNDkzNGI4NDQwNTllMDVjMTkwNzNhYjg4MGY=',
    },
  } as unknown as ShipStationAccount;

  let client: ShipStationAPIClient;
  beforeEach(() => {
    client = new ShipStationAPIClient(account);
    dateRange = {start: new Date(Date.now() - 8 * dayTime), end: new Date(Date.now() - dayTime)};
  });

  it('should found the user details', async () => {
    const user = await client.user();

    const userDetailsExpected = {
      userId: '66344c20-3f4d-40e7-a0e5-d5cdfc93e013',
      userName: 'smhenrietta@gmail.com',
      name: 'Stephanie Henry',
    };

    expect(user).toMatchObject(userDetailsExpected);
  });

  it('should return stores dictionary', async () => {
    const stores = await client.stores();

    expect(stores).toEqual({'61749': 'Manual Orders', '83840': 'Amazon', '89944': 'Shopify'});
  });

  it(' should get shipments report with shipDate filter ', async () => {
    const shipments = await client.shipmentsReport(dateRange, {filter: 'shipDate'});

    expect(shipments.data).toBeDefined();
  }, 10000);

  it(' should get shipments report with createDate filter ', async () => {
    const shipments = await client.shipmentsReport(dateRange, {filter: 'createDate'});

    expect(shipments.data).toBeDefined();
  }, 10000);

  it(' should get ordersAndLineItemsReport report with orderDate filter ', async () => {
    const ordersAndLineItems = await client.ordersReport(dateRange, {filter: 'orderDate'});

    expect(ordersAndLineItems.data).toBeDefined();
  }, 10000);

  it(' should get ordersAndLineItems report with modifyDate filter ', async () => {
    const ordersAndLineItems = await client.ordersReport(dateRange, {filter: 'modifyDate'});

    expect(ordersAndLineItems.data).toBeDefined();
  }, 10000);
});
