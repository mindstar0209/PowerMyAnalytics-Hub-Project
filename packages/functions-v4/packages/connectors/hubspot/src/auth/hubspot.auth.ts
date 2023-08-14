import {UserGrantAuth} from '@pma-functions/connectors-base/src/auth/user-grant.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {HubspotAccount} from '../hubspot.account';
import {HubspotAPIClient} from '../api/hubspot.api';

export class HubspotAuth extends UserGrantAuth<HubspotAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  constructor() {
    super('hubspot', {
      clientId: '62534b8e-ebcb-4783-b51a-642dd8a6dd08',
      clientSecret: process.env.HUBSPOT_CLIENT_SECRET!,
      tokenHost: 'https://api.hubapi.com/oauth/v1/',
      tokenPath: 'token',
      authorizationHost: 'https://app.hubspot.com/oauth/',
      authorizationPath: 'authorize',
      authScope:
        'crm.schemas.deals.read crm.objects.owners.read crm.objects.companies.read crm.lists.read crm.objects.deals.read crm.schemas.contacts.read crm.objects.contacts.read crm.schemas.companies.read content business-intelligence forms',
      apiUrl: 'https://api.hubapi.com/',
    });
  }

  static getClient(account: Partial<HubspotAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new HubspotAPIClient(account as HubspotAccount);
  }

  async account(token: Token) {
    const client = HubspotAuth.getClient({token});
    // TODO fix account method if needed
    // scopes and domain
    const accessReq = await this.request(`oauth/v1/access-tokens/${token.access_token}`, token, 'access token data');
    const access = accessReq.data;
    // account data
    const ownerReq = await this.request('owners/v2/owners', token, 'owners');
    const owner = ownerReq.data.find(e => e.email === access.user.toLowerCase());
    delete owner.portalId;
    // timezone and currency
    const meReq = await this.request('integrations/v1/me', token, 'me');
    const me = meReq.data;
    return Object.assign(
      {
        id: String(access.hub_id),
        name: owner.firstName + ' ' + owner.lastName + ' - ' + access.hub_domain,
        email: owner.email,
        photoURL: null,
        domain: access.hub_domain,
        scopes: access.scopes,
        timezone: me.timeZone,
        currency: me.currency,
      },
      owner
    );
  }
}
