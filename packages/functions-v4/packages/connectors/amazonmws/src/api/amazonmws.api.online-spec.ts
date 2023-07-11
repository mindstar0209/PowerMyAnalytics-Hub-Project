import {AmazonMwsAPIClient} from './amazonmws.api';
import {AmazonMwsAccount} from '../amazonmws.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {AmazonMwsAuth} from '../auth/amazonmws.auth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMwsFeesReportConfig} from '../connectors/amazonmws/reports/fees.report';

describe('AmazonMws API', () => {
  const auth = new AmazonMwsAuth();
  let account: AmazonMwsAccount;
  let client: AmazonMwsAPIClient;
  let dateRange: DateRange;
  let config: AmazonMwsFeesReportConfig;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<AmazonMwsAccount>('amazonmws-A326LKKW4BNV1A');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-05-20'), end: new Date('2023-05-21')};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AmazonMwsAPIClient(account);
  });

  it('should get fees report', async () => {
    config = {type: 'fees', marketplace_id: 'A1AM78C64UM0Y8'};
    const otherParams = config.page
      ? {query: {NextToken: config.page}}
      : {
          query: {
            PostedAfter: toShortISO(dateRange.start),
            PostedBefore: toShortISO(dateRange.end),
          },
        };
    const fees = await client.fees(otherParams);

    expect(fees.data).toBeDefined();
  }, 60000);

  it('should get listing orders report', async () => {
    const orders = await client.listingsReports('orders', dateRange);

    expect(orders.extras).toBeDefined();
  }, 5000);

  it('should get listing estimated fee FBA report', async () => {
    const estimated = await client.listingsReports('estimated_fee_FBA', dateRange);

    expect(estimated.extras).toBeDefined();
  }, 5000);

  it('should get listing returns report', async () => {
    const estimated = await client.listingsReports('returns', dateRange);

    expect(estimated.extras).toBeDefined();
  }, 5000);

  it('should get listing reimb report', async () => {
    const reimb = await client.listingsReports('reimb', dateRange);

    expect(reimb.extras).toBeDefined();
  }, 5000);

  it('should get listing returns FBA report', async () => {
    const returnsFba = await client.listingsReports('returns_FBA', dateRange);

    expect(returnsFba.extras).toBeDefined();
  }, 5000);

  it('should get listing feedback report', async () => {
    const feedback = await client.listingsReports('feedback', dateRange);

    expect(feedback.extras).toBeDefined();
  }, 5000);

  it('should get empty array for listing inventory events FBA report', async () => {
    await expect(() => client.listingsReports('inventory_events_FBA', dateRange)).rejects.toThrow(
      'Request for report type 2608 is not allowed at this time'
    );
  }, 5000);

  it('should get listing inventory report', async () => {
    const inventory = await client.listingsMarketplaceReport('inventory', config.marketplace_id as string);

    expect(inventory.extras).toBeDefined();
  }, 5000);

  it('should get listing estimated fee report', async () => {
    const estimatedFee = await client.listingsMarketplaceReport('estimated_fee', config.marketplace_id as string);

    expect(estimatedFee.extras).toBeDefined();
  }, 5000);

  it('should get listing inventory FBA report', async () => {
    const inventoryFba = await client.listingsMarketplaceReport('inventory_FBA', config.marketplace_id as string);

    expect(inventoryFba.extras).toBeDefined();
  }, 5000);

  it('should get listing excess inventory BA report', async () => {
    const excessInventoryFba = await client.listingsMarketplaceReport(
      'excess_inventory_FBA',
      config.marketplace_id as string
    );

    expect(excessInventoryFba.extras).toBeDefined();
  }, 5000);
});
