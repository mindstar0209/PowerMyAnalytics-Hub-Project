import {TwoStepAuth} from '@pma-functions/connectors-base/src/auth/two-step.auth';
import {AuthDetails, defaultCredentialsFields} from '@pma-functions/connectors-base/src/auth/client-credentials.auth';
import {Token} from '@pma-functions/connectors-base/src/account.document';
import {ShopifyAccount} from '../shopify.account';
import {ShopifyAPIClient} from '../api/shopify.api';

export class ShopifyAuth extends TwoStepAuth<ShopifyAccount> {
  /***
   * Authentication App: TODO url for app management
   * Admin Users: TODO admin user name and login email address
   * Can emulate redirect: TODO (example: No, app can only set up 1 redirect)
   */

  authDetails: AuthDetails = new AuthDetails(
    this.type,
    // TODO edit fields if needed
    defaultCredentialsFields.concat('')
  );

  constructor() {
    super('shopify', {
      clientId: 'c81eb35c53d80d8d2979df83c82f69f2',
      clientSecret: process.env.SHOPIFY_CLIENT_SECRET!,
      tokenHost: 'https://shop_id.myshopify.com/admin/oauth/',
      tokenPath: 'access_token',
      authorizationPath: 'authorize',
      authScope: 'read_orders,read_all_orders,read_products,read_customers,read_inventory',
    });
  }

  static getClient(account: Partial<ShopifyAccount>) {
    if (!account.token) {
      throw new Error('Missing account token');
    }

    return new ShopifyAPIClient(account as ShopifyAccount);
  }

  async account(token: Token) {
    const client = ShopifyAuth.getClient({token});
    // TODO fix account method if needed
    const req = await this.request('.myshopify.com/admin/api/2022-01/shop.json', token);
    const res = req.shop;
    return {
      id: res.id,
      name: res.name,
      email: res.email,
      photoURL: null,
      currency: res.currency,
      plan_name: res.plan_name,
      timezone: res.iana_timezone,
    };
  }
}
