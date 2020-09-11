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
  defaultPlan: 'BIZ'
};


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
  clientID: '1000.G17NCB5S6V7LJGNROC5M20PGAY9HFB',
  clientSecret: '9852931ba25961d999b3160fae8a26d93ea07c34d4',
  refreshToken: '1000.0154e17fdbf05ca2df0cbbfb2f6f996b.9e27c742cfe6b7c66f17de822229e9a1'
};
