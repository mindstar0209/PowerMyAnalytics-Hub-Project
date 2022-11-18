import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface StripeAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// app is under morgan.jones@powermyanalytics.com
// client id - https://dashboard.stripe.com/settings/applications (Integration -> Live mode client ID)
// client secret - https://dashboard.stripe.com/apikeys (Standard keys -> Secret key)
export const stripeAuthenticationConfig: StripeAuthenticationConfig = {
  clientId: 'ca_GyBMKPslgAEbyzJVFveQTTql1iXrjAh0',
  clientSecret: 'sk_live_YIgJIEtnkOhI2ppiNE0DrNgG004uo8JCqY',
  tokenHost: 'https://connect.stripe.com/oauth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'read_only',
  apiUrl: 'https://api.stripe.com/v1/',
};
