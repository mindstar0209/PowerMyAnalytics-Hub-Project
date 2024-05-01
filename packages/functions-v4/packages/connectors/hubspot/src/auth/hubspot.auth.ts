import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {HubspotAccount} from '../hubspot.account';
import {HubspotAPIClient} from '../api/hubspot.api';

export class HubSpotAuth extends UserGrantAuth<HubspotAccount> {
  /***
   * Authentication App: https://app.hubspot.com/developer/4707539/application/212478
   * Admin Users: morgan.jones@powermyanalytics.com
   * Can emulate redirect: only 1 redirectUri per app - production
   */
  additionalRedirectAuthFields = {
    // Warning Optional scopes should not be update it the UI app settings
    optional_scope: 'social tickets crm.objects.custom.read crm.objects.line_items.read crm.schemas.line_items.read',
  };

  constructor() {
    super('hubspot', {
      clientId: '62534b8e-ebcb-4783-b51a-642dd8a6dd08',
      clientSecret: process.env.HUBSPOT_CLIENT_SECRET!,
      tokenHost: 'https://api.hubapi.com/oauth/v1/',
      tokenPath: 'token',
      authorizationHost: 'https://app.hubspot.com/oauth/',
      authorizationPath: 'authorize',
      // Warning When changing scopes you must update it also in the UI app settings, or it will break our authorization flow
      authScope:
        'crm.schemas.deals.read crm.objects.owners.read crm.objects.companies.read crm.lists.read crm.objects.deals.read crm.schemas.contacts.read crm.objects.contacts.read crm.schemas.companies.read content business-intelligence forms',
    });
  }

  static getClient(account: Partial<HubspotAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new HubspotAPIClient(account as HubspotAccount);
  }

  async account(token: Token) {
    const client = HubSpotAuth.getClient({token});

    return await client.me(token.access_token);
  }
}
