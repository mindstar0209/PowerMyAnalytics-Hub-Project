import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface GoogleAuthenticationConfig extends GrantAuthenticationConfig {
  api: {
    authentication: string;
    myBusiness: string;
    analytics: {
      main: string;
      uploads: string;
    };
  };
}

// https://console.developers.google.com/apis/credentials/consent/edit?project=offline-transactions&duration=P1D
// https://console.developers.google.com/apis/credentials/oauthclient/606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com?project=offline-transactions
export const googleAuthenticationConfig: GoogleAuthenticationConfig = {
  clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
  clientSecret: 'BYleRlyFiiEMC2NDzFfLZma5',
  tokenHost: 'https://www.googleapis.com/oauth2/v4/',
  tokenPath: 'token',
  authorizationHost: 'https://accounts.google.com/o/oauth2/v2/',
  authorizationPath: 'auth',
  authScope: 'profile openid email https://www.googleapis.com/auth/adwords https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit',
  api: {
    authentication: 'https://www.googleapis.com/',
    myBusiness: 'https://mybusiness.googleapis.com/v4/',
    analytics: {
      main: 'https://www.googleapis.com/analytics/v3/',
      uploads: 'https://www.googleapis.com/upload/analytics/v3/',
    }
  }
};
