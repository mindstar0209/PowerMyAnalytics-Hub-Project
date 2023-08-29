import {AmazonMWSAPIClient} from './amazonmws.api';
import {AmazonMWSAccount} from '../amazonmws.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {AmazonMWSAuth} from '../auth/amazonmws.auth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMWSMarketplaceReportConfig} from '../connectors/amazonmws/reports/_baseLifeTimeReports';
import {AsyncComplexResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('AmazonMWS API', () => {
  const auth = new AmazonMWSAuth();
  let account: AmazonMWSAccount;
  let client: AmazonMWSAPIClient;
  let dateRange: DateRange;
  let config: AmazonMWSMarketplaceReportConfig;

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

  it('should get user marketplaces', async () => {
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
  }, 80000);

  it('should get orders report', async () => {
    const orders = await client.spReports('orders', dateRange);

    expect(orders.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get estimated fee FBA report', async () => {
    const estimated = await client.spReports('estimated_fee_FBA', dateRange);

    expect(estimated.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get returns report', async () => {
    const estimated = await client.spReports('returns', dateRange);

    expect(estimated.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get reimb report', async () => {
    const reimb = await client.spReports('reimb', dateRange);

    expect(reimb.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get returns FBA report', async () => {
    const returnsFba = await client.spReports('returns_FBA', dateRange);

    expect(returnsFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get feedback report', async () => {
    const feedback = await client.spReports('feedback', dateRange);

    expect(feedback.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get empty array for listing inventory events FBA report', async () => {
    await expect(() => client.spReports('inventory_events_FBA', dateRange)).rejects.toThrow(
      'Request for report type 2608 is not allowed at this time'
    );
  }, 5000);

  it('should get inventory report', async () => {
    const inventory = await client.spByMarketplaceReport('inventory', config.marketplace_id);

    expect(inventory.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get estimated fee report', async () => {
    const estimatedFee = await client.spByMarketplaceReport('estimated_fee', config.marketplace_id);

    expect(estimatedFee.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get inventory FBA report', async () => {
    const inventoryFba = await client.spByMarketplaceReport('inventory_FBA', config.marketplace_id);

    expect(inventoryFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);

  it('should get excess inventory FBA report', async () => {
    const excessInventoryFba = await client.spByMarketplaceReport('excess_inventory_FBA', config.marketplace_id);

    expect(excessInventoryFba.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  }, 5000);
});
