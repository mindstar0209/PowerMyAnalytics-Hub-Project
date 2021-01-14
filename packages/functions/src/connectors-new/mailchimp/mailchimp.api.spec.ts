import {MailchimpAPIClient} from './mailchimp.api';
import * as expect from 'expect';


describe('Mailchimp API', () => {
  const account = {
    accessToken: 'b2c8549c28b1fbaba20be8fc855fb71d',
    dc: 'us19'
  };

  it('should get correct account metadata', async () => {
    const client = new MailchimpAPIClient(account.accessToken);

    // TODO spy .setDC('us19')
    const metadata = await client.metadata();

    expect(metadata.dc).toEqual(account.dc);
    expect(metadata.user_id).toEqual(100463750);
    expect(metadata.login.email).toEqual('hannah@teleosmarketing.com');
    expect(metadata.accountname).toEqual('JMeds');
    expect(metadata.login.avatar).toEqual(null);
  });

  it('should get account timezone', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const me = await client.me();
    expect(me.account_timezone).toEqual('America/Chicago');
  });


})
