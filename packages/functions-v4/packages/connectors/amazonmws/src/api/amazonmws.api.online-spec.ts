import {AmazonMWSAPIClient} from './amazonmws.api';
import {AmazonMWSAccount} from '../amazonmws.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMWSAuth} from '../auth/amazonmws.auth';
import {AsyncComplexResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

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

  it('should get user marketplace', async () => {
    const userMarketplaces = await client.userMarketplaces();

    expect(userMarketplaces).toBeTruthy();
  });

  it('should get fees report', async () => {
    const otherParams = {
      query: {
        PostedAfter: toShortISO(dateRange.start),
        PostedBefore: toShortISO(dateRange.end),
      },
    };
    const fees = await client.fees(otherParams);

    expect(fees).toBeInstanceOf(DataResponse);
  }, 100000);

  it('should get orders report', async () => {
    const orders = await client.spReport('GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_GENERAL', dateRange);

    expect(orders.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get estimated fee FBA report', async () => {
    const estimated = await client.spReport('GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA', dateRange);

    expect(estimated.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get returns report', async () => {
    const returns = await client.spReport('GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE', dateRange);

    expect(returns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get reimb report', async () => {
    const reimb = await client.spReport('GET_FBA_REIMBURSEMENTS_DATA', dateRange);

    expect(reimb.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get returns FBA report', async () => {
    const returnsFba = await client.spReport('GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA', dateRange);

    expect(returnsFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get feedback report', async () => {
    const feedback = await client.spReport('GET_SELLER_FEEDBACK_DATA', dateRange);

    expect(feedback.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get empty array for inventory events FBA report', async () => {
    await expect(() => client.spReport('GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA', dateRange)).rejects.toThrow(
      'Request for report type 2608 is not allowed at this time'
    );
  }, 5000);

  it('should get sale and traffic report', async () => {
    const otherParams = {
      dataStartTime: dateRange.start,
      dataEndTime: dateRange.end,
      reportOptions: {dateGranularity: 'DAY'},
    };
    const feedback = await client.spByMarketplaceReport(
      'GET_SALES_AND_TRAFFIC_REPORT',
      config.marketplace_id as string,
      otherParams
    );

    expect(feedback.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get inventory report', async () => {
    const inventory = await client.spByMarketplaceReport('GET_MERCHANT_LISTINGS_DATA', config.marketplace_id as string);

    expect(inventory.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get estimated fee report', async () => {
    const estimatedFee = await client.spByMarketplaceReport(
      'GET_REFERRAL_FEE_PREVIEW_REPORT',
      config.marketplace_id as string
    );

    expect(estimatedFee.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get inventory FBA report', async () => {
    const inventoryFba = await client.spByMarketplaceReport(
      'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA',
      config.marketplace_id as string
    );

    expect(inventoryFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get excess inventory FBA report', async () => {
    const excessInventoryFba = await client.spByMarketplaceReport(
      'GET_FBA_INVENTORY_PLANNING_DATA',
      config.marketplace_id as string
    );

    expect(excessInventoryFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);
});
