import {accountsService} from '@pma-functions/core/src/services';
import {TheTradeDeskBody} from '../connectors/thetradedesk/reports/_baseReport';
import {TheTradeDeskAuth} from '../auth/thetradedesk.auth';
import {TheTradeDeskAPIClient} from './thetradedesk.api';
import {TheTradeDeskAccount} from '../thetradedesk.account';

describe('TheTradeDesk API', () => {
  let account: TheTradeDeskAccount;
  let client: TheTradeDeskAPIClient;
  const auth = new TheTradeDeskAuth();
  let body: TheTradeDeskBody;

  beforeAll(async () => {
    const accountSnapshot = await accountsService.get('thetradedesk-v1q2r0f');
    account = await auth.getAccount(accountSnapshot);
  }, 100000);

  beforeEach(() => {
    client = new TheTradeDeskAPIClient(account);
  });

  it('should return client advertisers', async () => {
    const advertisers = await client.getAdvertisers(account);

    expect(advertisers).toBeDefined();
  }, 10000);

  it('should get account partner details', async () => {
    const partner = await client.partner();

    expect(partner.PartnerId).toEqual('v1q2r0f');
    expect(partner.PartnerName).toEqual('Octane Marketing');
  }, 10000);

  describe('TheTradeDesk base reports', () => {
    beforeEach(async () => {
      body = {
        AdvertiserId: '7104045168843653122',
        PageSize: 10000,
        // TODO page
      };
    });

    it('should get campaigns report', async () => {
      const res = await client.baseReport('campaigns', body);

      expect(res.data).toBeDefined();
    });

    it('should get ad groups report', async () => {
      const res = await client.baseReport('adgruops', body);

      expect(res.data).toBeDefined();
    });

    it('should get ads report', async () => {
      const res = await client.baseReport('ads', body);

      expect(res.data).toBeDefined();
    });
  });
});
