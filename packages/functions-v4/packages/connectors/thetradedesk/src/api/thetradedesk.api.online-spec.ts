import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {TheTradeDeskBody} from '../connectors/thetradedesk/reports/_baseReport';
import {TheTradeDeskAuth} from '../auth/thetradedesk.auth';
import {TheTradeDeskAPIClient} from './thetradedesk.api';
import {TheTradeDeskAccount} from '../thetradedesk.account';
import {firestore} from '@pma-functions/core/src/firebase';

describe('TheTradeDesk API', () => {
  let account: TheTradeDeskAccount;
  let client: TheTradeDeskAPIClient;
  const auth = new TheTradeDeskAuth();
  let body: TheTradeDeskBody;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('thetradedesk-v1q2r0f');
    account = await auth.getAccount(accountSnapshot);
  }, 100000);

  beforeEach(() => {
    client = new TheTradeDeskAPIClient(account);
  });

  it('should return client advertisers', async () => {
    const advertisers = await client.getAdvertisers(account);

    expect(advertisers).toBeDefined();
  }, 150000);

  it('should get account partner details', async () => {
    const partner = await client.partner();

    expect(partner.PartnerId).toEqual('v1q2r0f');
    expect(partner.PartnerName).toEqual('Octane Marketing');
  }, 10000);

  describe('TheTradeDesk base reports', () => {
    beforeEach(async () => {
      body = {
        AdvertiserId: 'kymqvpi',
        PageSize: 10000,
        PageStartIndex: 0,
      };
    });

    it('should get campaigns report', async () => {
      const res = await client.baseReport('campaign', body);

      expect(res.data).toBeDefined();
    });

    it('should get ad groups report', async () => {
      const res = await client.baseReport('adgroup', body);

      expect(res.data).toBeDefined();
    });

    it('should get creatives report', async () => {
      const res = await client.baseReport('creative', body);

      expect(res.data).toBeDefined();
    });

    it('should get audience report', async () => {
      const res = await client.baseReport('audience', body);

      expect(res.data).toBeDefined();
    });

    it('should get geo report', async () => {
      const res = await client.baseReport('geosegment', body);

      expect(res.data).toBeDefined();
    });
  });
});
