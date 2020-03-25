import {GrantAuthenticationConfig} from '../base/base.oauth.grant';

export interface StripeAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// client id - https://dashboard.stripe.com/settings/applications
// client secret - https://dashboard.stripe.com/apikeys
// TODO change app keys to Morgan account (now under Amichay.miara account, because user can't "connect" to his own app)
export const stripeAuthenticationConfig: StripeAuthenticationConfig = {
  clientId: 'ca_G3BCAGVqehb3yFMkcz6qNIGLuW6WGVJC',
  clientSecret: 'sk_live_hwdjf2nHFG0mDO6rEIWphcdW003X3oAYpC',
  tokenHost: 'https://connect.stripe.com/oauth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'read_only',
  apiUrl: 'https://api.stripe.com/v1/'
};
