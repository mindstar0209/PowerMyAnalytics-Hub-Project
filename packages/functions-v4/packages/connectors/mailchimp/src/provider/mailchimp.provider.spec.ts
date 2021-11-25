import {MailchimpProvider} from './mailchimp.provider';

describe('Mailchimp Provider', () => {
  let provider: MailchimpProvider;

  beforeEach(() => {
    provider = new MailchimpProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
