import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface YahooAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

export const yahooAuthenticationConfig: YahooAuthenticationConfig = {
  clientId: 'dj0yJmk9dVczWk1pQ2lxYU5OJmQ9WVdrOWJqRlFNSHB6TjJzbWNHbzlNQS0tJnM9Y29uc3VtZXJzZWNyZXQmc3Y9MCZ4PWMw',
  clientSecret: '89a58688764d9e34fbf70a6ec2cf01d5b12cbe60',
  tokenHost: 'https://api.login.yahoo.com/oauth2/',
  tokenPath: 'get_token',
  authorizationPath: 'request_auth',
  authScope: 'admg-w sdps-r',
  apiUrl: 'https://api.gemini.yahoo.com'
};
