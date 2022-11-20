import {MailchimpAuth} from './mailchimp.auth';
import {MailchimpAPIClient} from '../api/mailchimp.api';

class MockMailchimpAPI {
  async metadata() {
    return {
      dc: 'us9',
      accountname: 'Power My Analytics',
      user_id: 33369841,
      login: {email: 'amitmoryossef@gmail.com', avatar: null},
    };
  }

  async me() {
    return {
      account_timezone: 'America/New_York',
    };
  }
}

describe('Mailchimp Auth', () => {
  let api: MailchimpAPIClient;

  beforeAll(() => {
    api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
  });

  let auth: MailchimpAuth;
  let getClientSpy: jest.SpyInstance;
  let meSpy: jest.SpyInstance;
  let metadataSpy: jest.SpyInstance;

  beforeEach(() => {
    auth = new MailchimpAuth();

    getClientSpy = jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    meSpy = jest.spyOn(api, 'me');
    metadataSpy = jest.spyOn(api, 'metadata');
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({});

    expect(getClientSpy).toHaveBeenCalled();
    expect(metadataSpy).toHaveBeenCalled();
    expect(meSpy).toHaveBeenCalled();

    expect(account).toEqual({
      id: 33369841,
      name: 'Power My Analytics',
      email: 'amitmoryossef@gmail.com',
      photoURL: null,
      metadata: {dc: 'us9', accountname: 'Power My Analytics', user_id: 33369841},
      timezone: 'America/New_York',
    });
  });
});
