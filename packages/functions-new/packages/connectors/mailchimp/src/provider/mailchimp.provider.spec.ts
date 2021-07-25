import {MailchimpAPIClient} from '../api/mailchimp.api';
import {MailchimpProvider} from './mailchimp.provider';


class MockMailchimpAPI {
  async metadata() {
    return {
      dc: 'us9',
      accountname: 'Power My Analytics',
      user_id: 33369841,
      login: {email: 'amitmoryossef@gmail.com', avatar: null}
    };
  }

  async me() {
    return {
      account_timezone: 'America/New_York'
    };
  }
}


describe('Mailchimp Provider', () => {
  let api: MailchimpAPIClient;

  beforeAll(() => {
    api = new MockMailchimpAPI() as MailchimpAPIClient;
  });

  let provider: MailchimpProvider;
  let getClientSpy: jest.SpyInstance;
  let meSpy: jest.SpyInstance;
  let metadataSpy: jest.SpyInstance;

  beforeEach(() => {
    provider = new MailchimpProvider();

    getClientSpy = jest.spyOn(MailchimpProvider, 'getClient').mockImplementation(() => api);
    meSpy = jest.spyOn(api, 'me');
    metadataSpy = jest.spyOn(api, 'metadata');
  });

  it('should get the correct account object', async () => {
    const account = await provider.account({});

    expect(getClientSpy).toHaveBeenCalled();
    expect(metadataSpy).toHaveBeenCalled();
    expect(meSpy).toHaveBeenCalled();

    expect(account).toEqual({
      id: 33369841,
      name: 'Power My Analytics',
      email: null,
      photoURL: null,
      metadata: {dc: 'us9', accountname: 'Power My Analytics', user_id: 33369841},
      timezone: 'America/New_York'
    });
  });
});
