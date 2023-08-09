import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {GoogleAccount} from '../google.account';
import {GoogleAPIClient} from '../api/google.api';

export class GoogleAuth extends UserGrantAuth<GoogleAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('google', {
      clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      tokenHost: 'https://www.googleapis.com/oauth2/v4/',
      tokenPath: 'token',
      authorizationHost: 'https://accounts.google.com/o/oauth2/v2/',
      authorizationPath: 'auth',
      authScope:
        'profile openid email https://www.googleapis.com/auth/adwords https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/youtube https://www.googleapis.com/auth/youtubepartner https://www.googleapis.com/auth/yt-analytics-monetary.readonly https://www.googleapis.com/auth/bigquery https://www.googleapis.com/auth/bigquery.insertdata',
      developerToken: 'I7fO8dEslQDvgFbWNLA8gA',
      api: {
        authentication: 'https://www.googleapis.com/',
        myBusiness: {
          main: 'https://mybusiness.googleapis.com/v4/',
          accounts: 'https://mybusinessaccountmanagement.googleapis.com/v1/',
          locations: 'https://mybusinessbusinessinformation.googleapis.com/v1/',
          insights: 'https://businessprofileperformance.googleapis.com/v1/',
        },
        ads: 'https://googleads.googleapis.com/v14/',
        analytics: {
          main: 'https://www.googleapis.com/analytics/v3/',
          uploads: 'https://www.googleapis.com/upload/analytics/v3/',
          report: 'https://analyticsreporting.googleapis.com/v4/',
          multiChannelFunnels: 'https://analytics.googleapis.com/analytics/v3/',
        },
        GA4: {
          main: 'https://analyticsadmin.googleapis.com/v1alpha/',
          report: 'https://analyticsdata.googleapis.com/v1beta/properties/',
        },
        searchConsole: 'https://www.googleapis.com/webmasters/v3/',
        youtube: {
          data: 'https://www.googleapis.com/youtube/v3/',
          analytics: 'https://youtubeanalytics.googleapis.com/v2/',
        },
        bigQuery: {main: 'https://bigquery.googleapis.com/bigquery/v2/'},
      },
    });
  }

  static getClient(account: Partial<GoogleAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new GoogleAPIClient(account as GoogleAccount);
  }

  async account(token: Token) {
    const client = GoogleAuth.getClient({token});
    // TODO fix account method if needed
    const account = await this.client.request('oauth2/v3/userinfo?alt=json', token);
    console.info('Google account', account);
    return {
      id: account.sub,
      name: account.name,
      email: account.email,
      photoURL: account.picture,
      metadata: account,
      dontOverrideTZ: false,
    };
  }
}
