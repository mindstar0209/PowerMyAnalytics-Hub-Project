import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {stripeAuthenticationConfig, StripeAuthenticationConfig} from './stripe.config';

export interface StripeAccount extends ProviderAccountDocument {
  currency: string; // TODO don't use for schema() because of Stripe multi currencies support
  timezone: string;
}

export class StripeOAuthProvider extends ConnectorGrantOAuthProvider<StripeAccount, StripeAuthenticationConfig> {
  title = 'Stripe (Beta)';
  color = {base: '#6772e5', contrast: 'white'};

  constructor() {
    super('stripe', stripeAuthenticationConfig);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Stripe', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      throw new Error(json.code + ': ' + json.message);
    }

    return json;
  }

  async account(token: Token) {
    const account = await this.request(`accounts/${token.stripe_user_id}`, token, 'profile');

    return {
      id: account.id,
      name: account.settings.dashboard.display_name,
      email: account.email,
      photoURL: null, // TODO use account.settings.branding.logo - id that we generate link to
      currency: account.default_currency.toUpperCase(),
      timezone: account.settings.dashboard.timezone
    }
  }
}
