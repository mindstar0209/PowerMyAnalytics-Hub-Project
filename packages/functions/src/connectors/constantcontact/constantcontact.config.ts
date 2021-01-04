import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface ConstantContactAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://constantcontact.mashery.com/apps/myapps
export const constantcontactAuthenticationConfig: ConstantContactAuthenticationConfig = {
  clientId: '4cbswbsjtmke7865vnxx7af9',
  clientSecret: 'd7F4PP66uUa84CSx7V2awGYn',
  tokenHost: 'https://oauth2.constantcontact.com/oauth2/oauth/',
  tokenPath: 'token',
  authorizationPath: 'siteowner/authorize',
  apiUrl: 'https://api.constantcontact.com/v2/'
};
