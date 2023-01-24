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

    expect(user.userId).toBeDefined();
    expect(user.userName).toBeDefined();
    expect(user.name).toBeDefined();
  });

  it('buildStores should return stores information', async () => {
    const stores = await client.stores();

    expect(stores).toEqual({'61749': 'Manual Orders', '83840': 'Amazon', '89944': 'Shopify'});
  });

  it(' should get shipments report ', async () => {
    const shipments = await client.getShipments(dateRange, {type: '', filter: 'shipDate'});

    expect(shipments.data).toBeDefined();
  }, 10000);

  it(' should get ordersAndLineItemsReport report ', async () => {
    const ordersAndLineItems = await client.getOrders(dateRange, {type: '', filter: 'orderDate'});

    expect(ordersAndLineItems.data).toBeDefined();
  }, 10000);
});
