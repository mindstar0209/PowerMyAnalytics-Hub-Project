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

  // TODO: test API method

  it('should found the user details', async () => {
    const me = await client.me();

    // account could have num of users
    const userDetailsExpected = {
      userId: '66344c20-3f4d-40e7-a0e5-d5cdfc93e013',
      userName: 'smhenrietta@gmail.com',
      name: 'Stephanie Henry',
    };
    expect(me.data.find((u: any) => u.userId === '66344c20-3f4d-40e7-a0e5-d5cdfc93e013')).toMatchObject(
      userDetailsExpected
    );
  });

  it(' should get shipments report ', async () => {
    const shipments = await client.shipmentsReport(dateRange, {type: '', filter: 'shipDate'});
    expect(shipments.data).toBeDefined();
  }, 10000);

  it(' should get ordersLineItemsReport report ', async () => {
    const ordersLineItems = await client.ordersAndLineItemsReport(dateRange, {type: '', filter: 'orderDate'});

    console.log('TESTING', ordersLineItems);
    expect(ordersLineItems.data).toBeDefined();
  }, 10000);

  // it(' should get orders report ', async () => {
  //   const shipments = await client.ordersReport(dateRange, {type: '', filter: 'orderDate'});
  //   expect(shipments.data).toBeDefined();
  // }, 10000);
  //
  // it(' should get orders dimensions report ', async () => {
  //   const shipments = await client.ordersDimensionsReport(dateRange, {type: '', filter: 'shipDate'});
  //   expect(shipments.data).toBeDefined();
  // }, 10000);
  //
  // it(' should get line items report ', async () => {
  //   const shipments = await client.lineItemsReport(dateRange, {type: '', filter: 'shipDate'});
  //   expect(shipments.data).toBeDefined();
  // }, 10000);
});
