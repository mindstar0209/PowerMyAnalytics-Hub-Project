import {ConnectorOAuthProvider} from '../base/base.oauth';
import {Token} from 'simple-oauth2';
import {googleAuthenticationConfig} from './google.config';
import {GoogleAPIClient} from './google.helper';
import {ProviderAccountDocument} from '../base/account.document';

export interface GoogleAccount extends ProviderAccountDocument {
  metadata: any;

  myBusinessAccounts?: {
    id: string,
    name: string,
    locations: string[]
  }[];
}

export class GoogleOAuthProvider extends ConnectorOAuthProvider<GoogleAccount> {
  type = 'google';
  title = 'Google';
  color = {base: '#4285F4', contrast: 'white'};

  additionalRedirectAuthFields = {
    prompt: 'consent',
    access_type: 'offline'
  };

  client = new GoogleAPIClient(googleAuthenticationConfig.api.authentication);

  constructor() {
    super('google', googleAuthenticationConfig);
  }

  async account(token: Token) {
    const account: any = await this.client.request('oauth2/v3/userinfo?alt=json', token);
    console.log('Google account', account);

    return {
      id: account.sub,
      name: account.name,
      email: account.email,
      photoURL: account.picture,
      metadata: account
    };
  }
}
