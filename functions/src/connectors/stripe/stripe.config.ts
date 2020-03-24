import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface StripeAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// client id - https://dashboard.stripe.com/settings/applications
// client secret - https://dashboard.stripe.com/apikeys
export const stripeAuthenticationConfig: StripeAuthenticationConfig = {
  clientId: 'ca_GyBMKPslgAEbyzJVFveQTTql1iXrjAh0',
  clientSecret: 'sk_live_YIgJIEtnkOhI2ppiNE0DrNgG004uo8JCqY',
  tokenHost: 'https://connect.stripe.com/oauth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'read_only',
  apiUrl: 'https://api.stripe.com/v1/'
};
