import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {FacebookAdsAccount} from '../facebook.account';
import {FacebookAdsAPIClient} from '../api/facebook.api';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {facebookOauthScopes} from '../connectors/facebook_ads/constants';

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
    });
  }

  static getClient(account: Partial<FacebookAdsAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new FacebookAdsAPIClient(account as FacebookAdsAccount);
  }

  async getScopes(
    accountSnapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<Dictionary<{label: string; isAuthorized: boolean}>> {
    const account = await this.getAccount(accountSnapshot as any);
    const token = account.token;
    const client = FacebookAdsAuth.getClient({token});

    const tokenDebug: DataResponse = await client.debugToken();

    return this.getAuthorizedScopes(tokenDebug.data.scopes || [], facebookOauthScopes);
  }

  async account(token: Token) {
    const client = FacebookAdsAuth.getClient({token});

    const account = await client.me();

    console.info('Facebook account', account);

    return {
      id: account.id,
      name: account.name,
      email: account.email || null,
      timezone: 'America/Los_Angeles',
      photoURL: `https://graph.facebook.com/${account.id}/picture?type=small`,
    } as FacebookAdsAccount;
  }

  private getAuthorizedScopes(
    accountScopes: string[],
    scopeLabels: Dictionary<string> = {}
  ): Dictionary<{label: string; isAuthorized: boolean}> {
    const scopesDictionary: Dictionary<any> = {};
    const allScopes: string[] = this.getAllScopes();

    allScopes.forEach((s: string) => {
      const label = scopeLabels[s] ?? s;
      const isAuthorized = accountScopes.includes(s);
      scopesDictionary[s] = {label, isAuthorized};
    });

    return scopesDictionary;
  }

  private getAllScopes(): string[] {
    if (Array.isArray(this.oAuthScope)) {
      return this.oAuthScope;
    }
    if (typeof this.oAuthScope === 'string') {
      return this.oAuthScope.split(' ');
    }
    return [];
  }
}
