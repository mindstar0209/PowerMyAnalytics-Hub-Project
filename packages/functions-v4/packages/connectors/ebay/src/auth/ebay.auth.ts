import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {EbayAccount} from '../ebay.account';
import {EbayAPIClient} from '../api/ebay.api';

export class EbayAuth extends UserGrantAuth<EbayAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('ebay', {
      clientId: 'PMAIndus-Analytic-PRD-f246ab013-d26ccdf5',
      clientSecret: process.env.EBAY_CLIENT_SECRET!,
      tokenHost: 'https://api.ebay.com/identity/v1/oauth2/',
      tokenPath: 'token',
      authorizationHost: 'https://auth.ebay.com/oauth2/',
      authorizationPath: 'authorize',
      authScope:
        'https://api.ebay.com/oauth/api_scope https://api.ebay.com/oauth/api_scope/sell.marketing.readonly https://api.ebay.com/oauth/api_scope/sell.marketing https://api.ebay.com/oauth/api_scope/sell.inventory.readonly https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.account.readonly https://api.ebay.com/oauth/api_scope/sell.account https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
      redirectUri: 'PMA_Industries_-PMAIndus-Analyt-uuozuy',
      apiUrl: 'https://api.ebay.com/',
      xmlApiUrl: 'https://api.ebay.com/ws/api.dll',
      accountDeletionEndpoint:
        'https://us-central1-power-my-analytics.cloudfunctions.net/connectors-ebay-deleteAccount',
      verificationToken: 'ba693fc0-1945-4b9a-b87a-eac9f1f9f87b',
    });
  }

  static getClient(account: Partial<EbayAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new EbayAPIClient(account as EbayAccount);
  }

  async account(token: Token) {
    const client = EbayAuth.getClient({token});
    // TODO fix account method if needed
    const accountReq = await this.xmlRequest(token, 'profile');
    // remove all appearances of .text in json object
    this.xmlobj2json(accountReq);
    const account = accountReq.GetUserResponse.User;
    return {
      id: account.UserID,
      name: account.Email,
      email: account.Email,
      photoURL: null,
      site: account.Site,
    };
  }
}
