export interface ZohoSubscriptionsServiceConfigModel {
  api: string;
  authToken: string;
  organizationId: string;
  planCode: {
    monthly: string,
    yearly: string,
    agency: string
  };
  paymentAddon: string;
}


export const ZohoSubscriptionsServiceConfig: ZohoSubscriptionsServiceConfigModel = {
  api: 'https://subscriptions.zoho.com/api/v1/',
  authToken: 'cc2b2af4b8d78bc600367c3c88dd54b7',
  organizationId: '58318612',
  planCode: {
    monthly: 'AI-DC-02',
    yearly: 'AI-DC-03',
    agency: 'TODO'
  },
  paymentAddon: 'ACCOUNTS'
};
