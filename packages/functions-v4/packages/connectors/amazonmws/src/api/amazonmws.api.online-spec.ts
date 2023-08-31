import {AmazonMWSAPIClient} from './amazonmws.api';
import {AmazonMWSAccount} from '../amazonmws.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMWSAuth} from '../auth/amazonmws.auth';

describe('AmazonMWS API', () => {
  const auth = new AmazonMWSAuth();
  let account: AmazonMWSAccount;
  let client: AmazonMWSAPIClient;
  let dateRange: DateRange;
  let config: any;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<AmazonMWSAccount>('amazonmws-A326LKKW4BNV1A');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-05-20'), end: new Date('2023-05-21')};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = AmazonMWSAuth.getClient(account);
    config = {type: '', marketplace_id: 'A1AM78C64UM0Y8'};
  });

  it('should get user market place', async () => {
    const userMarketplaces = await client.userMarketplaces();

    expect(userMarketplaces).toBeTruthy();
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
  }, 80000);

  it('should get listing orders report', async () => {
    const orders = await client.spReports('GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_GENERAL', dateRange);

    expect(orders.extras).toBeDefined();
  }, 5000);

  it('should get listing estimated fee FBA report', async () => {
    const estimated = await client.spReports('GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA', dateRange);

    expect(estimated.extras).toBeDefined();
  }, 5000);

  it('should get listing returns report', async () => {
    const estimated = await client.spReports('GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE', dateRange);

    expect(estimated.extras).toBeDefined();
  }, 5000);

  it('should get listing reimb report', async () => {
    const reimb = await client.spReports('GET_FBA_REIMBURSEMENTS_DATA', dateRange);

    expect(reimb.extras).toBeDefined();
  }, 5000);

  it('should get listing returns FBA report', async () => {
    const returnsFba = await client.spReports('GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA', dateRange);

    expect(returnsFba.extras).toBeDefined();
  }, 5000);

  it('should get listing feedback report', async () => {
    const feedback = await client.spReports('GET_SELLER_FEEDBACK_DATA', dateRange);

    expect(feedback.extras).toBeDefined();
  }, 5000);

  it('should get empty array for listing inventory events FBA report', async () => {
    await expect(() => client.spReports('GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA', dateRange)).rejects.toThrow(
      'Request for report type 2608 is not allowed at this time'
    );
  }, 5000);

  it('should get listing inventory report', async () => {
    const inventory = await client.spByMarketplaceReport('GET_MERCHANT_LISTINGS_DATA', config.marketplace_id as string);

    expect(inventory.extras).toBeDefined();
  }, 5000);

  it('should get listing estimated fee report', async () => {
    const estimatedFee = await client.spByMarketplaceReport(
      'GET_REFERRAL_FEE_PREVIEW_REPORT',
      config.marketplace_id as string
    );

    expect(estimatedFee.extras).toBeDefined();
  }, 5000);

  it('should get listing inventory FBA report', async () => {
    const inventoryFba = await client.spByMarketplaceReport(
      'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA',
      config.marketplace_id as string
    );

    expect(inventoryFba.extras).toBeDefined();
  }, 5000);

  it('should get listing excess inventory FBA report', async () => {
    const excessInventoryFba = await client.spByMarketplaceReport(
      'GET_FBA_INVENTORY_PLANNING_DATA',
      config.marketplace_id as string
    );

    expect(excessInventoryFba.extras).toBeDefined();
  }, 5000);
});
