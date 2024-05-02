import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {FacebookAccount} from '../facebook.account';
import {FacebookAPIClient} from '../api/facebook.api';

export class FacebookAuth extends UserGrantAuth<FacebookAccount> {
  /***
   * Authentication App: https://developers.facebook.com/apps/1459933777609153/fb-login/settings/?business_id=230009764132409
   * Admin Users: morgan.jones@powermyanalytics.com
   * Can emulate redirect: Yes (Facebook Login for Business -> Settings)
   */

  constructor() {
    super('facebook', {
      clientId: '1459933777609153',
      clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
      tokenHost: 'https://graph.facebook.com/',
      tokenPath: 'v19.0/oauth/access_token',
      authorizationHost: 'https://www.facebook.com/v19.0/',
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
    });
  }

  static getClient(account: Partial<FacebookAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new FacebookAPIClient(account as FacebookAccount);
  }

  async account(token: Token) {
    const client = FacebookAuth.getClient({token});

    const account = await client.me();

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
