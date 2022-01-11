import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import fetch from 'node-fetch';
import {stripeAuthenticationConfig, StripeAuthenticationConfig} from './stripe.config';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import Stripe from 'stripe';
import {AuthorizationError} from '../../utils/errors/errors';

export interface StripeAccount extends ProviderAccountDocument {
  currency: string; // TODO don't use for schema() because of Stripe multi currencies support
  timezone: string;
}

export class StripeOAuthProvider extends ConnectorGrantOAuthProvider<StripeAccount, StripeAuthenticationConfig> {
  title = 'Stripe';
  color = {base: '#6772e5', contrast: 'white'};

  constructor() {
    super('stripe', stripeAuthenticationConfig);
  }

  stripeClient(token: Token) {
    // https://www.npmjs.com/package/stripe
    return new Stripe(token.access_token, {apiVersion: '2020-08-27'}) as any;
  }

  async requestReport(token: Token, type: any, method: any, otherParams: any = {}): Promise<DataResponse> {
    console.info('Requesting Stripe Client', token, type, method, otherParams);

    const stripe = this.stripeClient(token);

    let json;
    try {
      json = await stripe[type][method](otherParams);
    } catch (e) {
      console.error(e);
      const message = e.raw.message;
      if (e.code === 'platform_api_key_expired') {
        throw new AuthorizationError(message);
      }
      throw new Error(message);
    }

    // pagination
    const extras: any[] = [];
    if (json.has_more) {
      console.log('in pagination');
      const lastObjectId = json.data[json.data.length - 1].id;
      extras.push(new PaginationComplexResponse({starting_after: lastObjectId}));
    }

    return new DataResponse(json, extras);
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}) {
    const reqUrl = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting Stripe', reqUrl, token, type, otherParams);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + token.access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      if ('error' in json) {
        const message = json.error.code + ': ' + json.error.message;
        if (json.error.code === 'platform_api_key_expired') {
          throw new AuthorizationError(message);
        }
        throw new Error(message);
      }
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
    };
  }
}
