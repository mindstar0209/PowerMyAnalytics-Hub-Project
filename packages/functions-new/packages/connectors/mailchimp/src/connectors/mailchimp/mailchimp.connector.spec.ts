import {MailchimpConnector} from './mailchimp.connector';

describe('Mailchimp Connector', () => {
  let connector: MailchimpConnector;

  beforeEach(() => {
    connector = new MailchimpConnector();
  });

  it('should create', () => {
    expect(connector).toBeTruthy();
  })
});
