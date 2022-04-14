import {Token} from 'simple-oauth2';
import {CONNECTOR_AUTH_SCOPES, GoogleAuthenticationConfig, googleAuthenticationConfig} from './google.config';
import {GoogleAPIClient} from './google.helper';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {GoogleMyBusinessSubAccount} from './google.mybusiness.connector';
import {GoogleAdsSubAccount} from './google.ads.connector';
import {GoogleAnalyticsViews} from './google.analytics.connector';
import {YouTubeChannel} from './google.youtube.connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {BadRequestError} from '../../utils/errors/errors';

export interface GoogleAccount extends ProviderAccountDocument {
  metadata: any;

  myBusinessAccounts?: GoogleMyBusinessSubAccount[];
  adsAccounts?: GoogleAdsSubAccount[];
  analyticsAccounts?: GoogleAnalyticsViews[];
  GA4Accounts?: Dictionary<string>;
  searchConsoleSites?: string[];
  youTubeAccounts?: YouTubeChannel[];

  dontOverrideTZ: boolean;
}

export class GoogleOAuthProvider extends ConnectorGrantOAuthProvider<GoogleAccount, GoogleAuthenticationConfig> {
  title = 'Google';
  color = {base: '#4285F4', contrast: 'white', iconColors: ['#4285F4', '#DB4437', '#F4B400', '#0F9D58']};

  additionalRedirectAuthFields = {
    prompt: 'consent',
    access_type: 'offline'
  };

  client = new GoogleAPIClient(this.config.api.authentication);

  constructor() {
    super('google', googleAuthenticationConfig);
  }

  verifyScopes(account: GoogleAccount, type: string, wwwConnectorId: string, title: string) {
    const scopes = CONNECTOR_AUTH_SCOPES[type];
    if (scopes.some(scope => !account.token.scope.includes(scope))) {
      throw new BadRequestError(`Missing ${title} Scopes | https://support.powermyanalytics.com/portal/en/kb/articles/error-missing-${wwwConnectorId.replace(/_/g, '-')}-scopes`);
    }
  }

  async account(token: Token) {
    const account: any = await this.client.request('oauth2/v3/userinfo?alt=json', token);
    console.info('Google account', account);

    return {
      id: account.sub,
      name: account.name,
      email: account.email,
      photoURL: account.picture,
      metadata: account,
      dontOverrideTZ: false
    };
  }
}
