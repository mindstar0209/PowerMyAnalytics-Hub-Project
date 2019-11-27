import {AuthenticationConfig} from '../base/base.oauth';

export interface GoogleAuthenticationConfig extends AuthenticationConfig {
  api: {
    authentication: string;
    myBusiness: string;
  };
}

export const googleAuthenticationConfig: GoogleAuthenticationConfig = {
  clientId: '606653648723-k566fvtsbo079dgdtctekhuih0eiccnn.apps.googleusercontent.com',
  clientSecret: 'BYleRlyFiiEMC2NDzFfLZma5',
  tokenHost: 'https://',
  tokenPath: 'www.googleapis.com/oauth2/v4/token',
  authorizationPath: 'accounts.google.com/o/oauth2/v2/auth',
  authScope: 'profile openid email https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/analytics https://www.googleapis.com/auth/analytics.edit',
  api: {
    authentication: 'https://www.googleapis.com/',
    myBusiness: 'https://mybusiness.googleapis.com/v4/'
  }
};
