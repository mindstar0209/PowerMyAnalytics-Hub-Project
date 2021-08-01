import {MailchimpAuth} from './mailchimp.auth';

describe('Mailchimp Auth', () => {
  let auth: MailchimpAuth;

  beforeEach(() => {
    auth = new MailchimpAuth('mailchimp');
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  })
});
