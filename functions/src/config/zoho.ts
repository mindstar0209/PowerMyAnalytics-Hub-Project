export interface ZohoSubscriptionsServiceConfig {
  api: string;
  authToken: string;
  organizationId: string;
  defaultPlan: string;
}


export const zohoSubscriptionsServiceConfig: ZohoSubscriptionsServiceConfig = {
  api: 'https://subscriptions.zoho.com/api/v1/',
  authToken: 'cc2b2af4b8d78bc600367c3c88dd54b7',
  organizationId: '58318612',
  defaultPlan: "BIZ"
};
