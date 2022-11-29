import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {MicrosoftAccount} from '../microsoft.account';
import {MicrosoftAPIClient} from '../api/microsoft.api';

export class MicrosoftAuth extends UserGrantAuth<MicrosoftAccount> {
  /***
   * Authentication App: https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationMenuBlade/Overview/appId/c081c11e-c2c9-450e-bad4-fea150a64623/isMSAApp/true
   * Admin Users: amitmoryossef@gmail.com
   * Can emulate redirect: No, app can only set up 1 redirect
   */
  constructor() {
    super('bing', {
      clientId: 'c081c11e-c2c9-450e-bad4-fea150a64623',
      clientSecret: process.env.BING_CLIENT_SECRET!,
      tokenHost: 'https://login.microsoftonline.com/common/oauth2/v2.0/',
      tokenPath: 'token',
      authorizationPath: 'authorize',
      authScope: 'https://ads.microsoft.com/ads.manage offline_access',
    });
  }

  static getClient(account: Partial<MicrosoftAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new MicrosoftAPIClient(account as MicrosoftAccount);
  }

  async account(token: Token) {
    const client = MicrosoftAuth.getClient({token});
    const user = await client.getUser();

    const account = {
      id: user.Id,
      name: user.Name ? `${user.Name.FirstName} ${user.Name.LastName}` : user.UserName,
      email: user.ContactInfo && user.ContactInfo.Email ? user.ContactInfo.Email : user.UserName,
      photoURL: null,
      CustomerId: null,
    };

    if (user.CustomerId) {
      // Get company name as account name
      const customer = await client.getCustomer(user.CustomerId);
      account.name = `${customer.Name} - ${account.name}`;
      account.CustomerId = user.CustomerId;
    }

    return account;
  }
}
