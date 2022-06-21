import {MailchimpAPIClient} from './mailchimp.api';
import {NotFoundError} from '@pma-functions/shared/src/errors';

describe('Mailchimp API', () => {
  const account = {
    accessToken: 'ecb118d9c328199ab8c51e3ccfee6677',
    dc: 'us9',
  };

  it('should get correct account metadata', async () => {
    const client = new MailchimpAPIClient(account.accessToken);

    const dcSpy = jest.spyOn(client, 'setDC');

    const metadata = await client.metadata();
    const metadataLogin = metadata.login as any;
    expect(metadata.dc).toEqual(account.dc);
    expect(metadata.user_id).toEqual(33369841);
    expect(metadataLogin.email).toEqual('amitmoryossef@gmail.com');
    expect(metadata.accountname).toEqual('Power My Analytics');
    expect(metadataLogin).toEqual(null);

    expect(dcSpy).toHaveBeenCalledWith(account.dc);
  });

  it('should get account timezone', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const me = await client.me();
    expect(me.account_timezone).toEqual('America/New_York');
  });

  it('should get unsubscribes report for a non-existing campaign should be not found', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.unsubscribesReport('1234');
    await expect(report).rejects.toEqual(
      new NotFoundError('Resource Not Found - The requested resource could not be found.')
    );
  });
});
