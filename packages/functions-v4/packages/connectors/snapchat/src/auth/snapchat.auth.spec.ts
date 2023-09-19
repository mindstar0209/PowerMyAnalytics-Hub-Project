import {SnapchatAuth} from './snapchat.auth';
import {SnapchatAPIClient} from '../api/snapchat.api';
import {SnapchatAccount} from '../snapchat.account';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

class MockSnapchatAPIClient {
  async me() {
    return new DataResponse({
      me: {
        id: '123',
        organization_id: '345',
        display_name: 'user123',
        email: 'user123@gmail.com',
      },
    });
  }
}

describe('SnapchatAuth', () => {
  let api: SnapchatAPIClient;
  let auth: SnapchatAuth;
  const testEnvironment = setupFirebaseTestEnvironment();

  beforeAll(() => {
    SnapchatAPIClient.rtdb = testEnvironment.database;
    api = new MockSnapchatAPIClient() as unknown as SnapchatAPIClient;
  });

  it('should throw error for missing account token', () => {
    expect(() => SnapchatAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should return correct SnapchatAPIClient', () => {
    const account = {
      token: 'meowmeowmeow',
      adAccounts: [
        {
          id: 'ad_account',
          advertiser_organization_id: '123',
          agency_representing_client: true,
          billing_center_id: '456',
          billing_type: 'test',
          client_paying_invoices: true,
          created_at: new Date('2022-04-27'),
          currency: 'USD',
          funding_source_ids: [],
          name: 'meowmeowmeow',
          organization_id: '678',
          organization_name: '910',
          status: 'test',
          timezone: 'Asia/Jerusalem',
          type: 'mock',
          updated_at: new Date('2022-04-27'),
        },
      ],
    } as unknown as SnapchatAccount;

    const client = SnapchatAuth.getClient(account);

    expect(client).toBeTruthy();
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new SnapchatAuth();
      getClientSpy = jest.spyOn(SnapchatAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const account = await auth.account({});

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();
      expect(account.id).toEqual('123');
      expect(account.organization_id).toEqual('345');
      expect(account.name).toEqual('user123');
      expect(account.email).toEqual('user123@gmail.com');
      expect(account.photoURL).toEqual(null);
    });
  });
});
