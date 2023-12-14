import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {FacebookAdsAccount} from '../facebook.account';
import {FacebookAdsAPIClient} from '../api/facebook.api';

export class FacebookAdsAuth extends UserGrantAuth<FacebookAdsAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('facebook', {
      clientId: '1459933777609153',
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
      tokenHost: 'https://graph.facebook.com/',
      tokenPath: 'v16.0/oauth/access_token',
      authorizationHost: 'https://www.facebook.com/v16.0/',
      authorizationPath: 'dialog/oauth',
      authScope: [
        'email',
        'ads_management',
        'ads_read',
        'business_management',
        'instagram_basic',
        'instagram_manage_insights',
        'leads_retrieval',
        'read_insights',
        'pages_read_engagement',
        'pages_read_user_content',
        'pages_show_list',
      ],
      appAccessToken: '1459933777609153|ZqaLanxl5aZSk_6ZRBIOjVD_0pw',
      apiUrl: 'https://graph.facebook.com/v16.0/',
    });
  }

  static getClient(account: Partial<FacebookAdsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new FacebookAdsAPIClient(account as FacebookAdsAccount);
  }

  async account(token: Token) {
    const client = FacebookAdsAuth.getClient({token});
    // TODO fix account method if needed
    const account = (await this.request('me', token, ['id', 'name', 'email', 'picture'])).data;
    console.info('Facebook account', account);
    return {
      id: account.id,
      name: account.name,
      email: account.email || null,
      timezone: 'America/Los_Angeles',
      photoURL: `https://graph.facebook.com/${account.id}/picture?type=small`,
    };
  }
}
