import {GrantAuthenticationConfig} from '../connectors/base/base.oauth.grant';

export interface SubscriptionsServiceConfig {
  api: string;
  organizationId: string;
  taxId: string;
  defaultPlan: string;

  oAuthConfig: GrantAuthenticationConfig;
  refreshToken: string;
  redirectUri: string;
}

export const SubscriptionsServiceConfig: SubscriptionsServiceConfig = {
  api: 'https://subscriptions.zoho.com/api/v1/',
  organizationId: '58318612',
  taxId: '165442000051626484',
  defaultPlan: 'BIZ23',
  oAuthConfig: {
    clientId: '1000.GC3Q7ZB8UXOK402550UYCJ8CDFXZ8Y',
    clientSecret: '82f8358aaf84653f879198cd2e4322ef2bd7c962bd',
    tokenHost: 'https://accounts.zoho.com/oauth/v2/',
    tokenPath: 'token',
    authorizationPath: '',
    authScope: 'ZohoSubscriptions.fullaccess.all',
    // authScope: // use when fullaccess.all is not available/working
    //   'ZohoSubscriptions.customers.CREATE,ZohoSubscriptions.customers.UPDATE,ZohoSubscriptions.customers.READ,ZohoSubscriptions.subscriptions.CREATE,ZohoSubscriptions.subscriptions.UPDATE,ZohoSubscriptions.subscriptions.READ,ZohoSubscriptions.invoices.CREATE,ZohoSubscriptions.invoices.UPDATE,ZohoSubscriptions.invoices.READ,ZohoSubscriptions.invoices.DELETE,ZohoSubscriptions.hostedpages.CREATE,ZohoSubscriptions.hostedpages.READ,ZohoSubscriptions.payments.CREATE,ZohoSubscriptions.payments.UPDATE,ZohoSubscriptions.payments.READ,ZohoSubscriptions.payments.DELETE',
  },
  refreshToken: '1000.d1bcfaa68089f0c9c8b88a629a64174e.48df122936db5105f5fe3b0f0b070613',
  redirectUri: 'https://pma-auth.firebaseapp.com',
};

// export const ZohoAuthUrl = `https://accounts.zoho.com/oauth/v2/auth?scope=${SubscriptionsServiceConfig.oAuthConfig.authScope}&client_id=${SubscriptionsServiceConfig.oAuthConfig.clientId}&state=testing&response_type=code&redirect_uri=https://pma-auth.firebaseapp.com&access_type=offline`
// https://hub.powermyanalytics.com/?state=testing&code=&location=us&accounts-server=https%3A%2F%2Faccounts.zoho.com&

// https://accounts.zoho.com/oauth/v2/token?code=1000.c54f2e8a9b7d1f3ff34d20b5efa4af46.eea8740f25dc0a8286c6ecd98dea459c&client_id=1000.GC3Q7ZB8UXOK402550UYCJ8CDFXZ8Y&client_secret=82f8358aaf84653f879198cd2e4322ef2bd7c962bd&redirect_uri=https://pma-auth.firebaseapp.com&grant_type=authorization_code

// curl https://accounts.zoho.com/oauth/v2/token \
//     -X POST \
//     -d 'code=1000.76b72c5b5649cf601e1fa0f34d73037a.a18213530e41177660f09acc61a8727d' \
//     -d 'client_id=1000.GC3Q7ZB8UXOK402550UYCJ8CDFXZ8Y' \
//     -d 'client_secret=82f8358aaf84653f879198cd2e4322ef2bd7c962bd' \
//     -d 'redirect_uri=https://pma-auth.firebaseapp.com' \
//     -d 'grant_type=authorization_code' \

// Zoho desk

export interface ZohoDeskConfig {
  apiEndpointToken: string;
  apiEndpointTicket: string;
  organizationId: string;
  clientID: string;
  clientSecret: string;
  refreshToken: string;
}

export const zohoDeskConfig: ZohoDeskConfig = {
  apiEndpointToken: 'https://accounts.zoho.com/oauth/v2/token',
  apiEndpointTicket: 'https://desk.zoho.com/api/v1/tickets',
  organizationId: '685971516',
  clientID: '1000.N7BMBHB1WJWWD6KYDWUFSLLJELNYXQ',
  clientSecret: 'b9c8f4bb65e3abd3fea3209aad6b00c934c1454187',
  refreshToken: '1000.658e3a0b5dcb7bb0cc9083302a18ad37.37efd04f8d7b161c91205dca4adae022',
};
