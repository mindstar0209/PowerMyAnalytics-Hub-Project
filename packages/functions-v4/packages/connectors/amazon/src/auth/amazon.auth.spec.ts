import {AmazonAuth} from './amazon.auth';
import {AmazonAPIClient} from '../api/amazon.api';
import {Token} from '@pma-functions/connectors-base/src/account.document';

class MockAmazonAPI {
  async me() {
    return {
      data: {
        user_id: 'amzn1.account.AHCTG73G2FNJFR46SKGHUGKLSBKQ',
        name: 'Amichay Miara',
        email: 'amichay.miara@powermyanalytics.com',
      },
    };
  }
}

describe('AmazonAuth', () => {
  let api: AmazonAPIClient;
  let auth: AmazonAuth;

  beforeAll(() => {
    api = new MockAmazonAPI() as unknown as AmazonAPIClient;
  });

  beforeEach(() => {
    auth = new AmazonAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => AmazonAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  describe('Mock data implementation', () => {
    let getClientSpy: jest.SpyInstance;
    let meSpy: jest.SpyInstance;

    beforeEach(() => {
      auth = new AmazonAuth();

      getClientSpy = jest.spyOn(AmazonAuth, 'getClient').mockImplementation(() => api);
      meSpy = jest.spyOn(api, 'me');
    });

    it('should create', () => {
      expect(auth).toBeTruthy();
    });

    it('should get the correct account object', async () => {
      const token: Token = {access_token: '12345', region: 'na'};
      const account = await auth.account(token);

      expect(getClientSpy).toHaveBeenCalled();
      expect(meSpy).toHaveBeenCalled();

      expect(account.id).toEqual('amzn1.account.AHCTG73G2FNJFR46SKGHUGKLSBKQ_NA');
      expect(account.name).toEqual('Amichay Miara (NA)');
      expect(account.email).toEqual('amichay.miara@powermyanalytics.com');
    });
  });
});
