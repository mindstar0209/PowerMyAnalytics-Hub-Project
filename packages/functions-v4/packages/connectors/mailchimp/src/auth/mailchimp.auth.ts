import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {MailchimpAccount} from '../mailchimp.account';
import {MailchimpAPIClient} from '../api/mailchimp.api';

export class MailchimpAuth extends UserGrantAuth<MailchimpAccount> {
  /***
   * Authentication App: https://us9.admin.mailchimp.com/account/oauth2/client?id=172196012118
   * Admin Users: AmitMY (amitmoryossef@gmail.com)
   * Can emulate redirect: No, app can only set up 1 redirect
   */

  constructor() {
    super('mailchimp', {
      clientId: '172196012118',
      clientSecret: '60404ace2ebe272a0258ecfb55643c6a2b2fff079ac20b242c',
      tokenHost: 'https://login.mailchimp.com/oauth2/',
      tokenPath: 'token',
      authorizationPath: 'authorize',
    });
  }

  static getClient(account: Partial<MailchimpAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    const client = new MailchimpAPIClient(account.token.access_token);
    if (account.metadata && account.metadata.dc) {
      client.setDC(account.metadata.dc);
    }
    return client;
  }

  async account(token: Token) {
    const client = MailchimpAuth.getClient({token});

    const metadata = await client.metadata();

    const account: Partial<MailchimpAccount> = {
      id: metadata.user_id,
      name: metadata.accountname,
      email: metadata.login && metadata.login.email ? metadata.login.email : null,
      photoURL: metadata.login && metadata.login.avatar ? metadata.login.avatar : null,
    };

    delete metadata.login;
    account.metadata = metadata;

    const me = await client.me();
    account.timezone = me.account_timezone;

    return account as MailchimpAccount;
  }
}
