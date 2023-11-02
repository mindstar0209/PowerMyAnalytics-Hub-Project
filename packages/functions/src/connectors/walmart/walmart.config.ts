import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';

export interface WalmartAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
  channelType: string;
}

export const walmartAuthenticationConfig: WalmartAuthenticationConfig = {
  tokenHost: 'https://marketplace.walmartapis.com',
  tokenPath: '/v3/token',
  apiUrl: 'https://marketplace.walmartapis.com',
  channelType: '1318e9b8-bee5-4ffe-ade5-74ce2336a602', // 1269#issuecomment-836791828
};

export const walmartScopes = ['reports', 'orders', 'returns']; // scopes for our reports ('shipping' scope enforce in the account function)

export const walmartOrderStatuses = ['Delivered', 'Shipped', 'Acknowledged', 'Created', 'Cancelled'];

export const walmartAsyncReportType = {
  inventory: 'ITEM',
  inventory_performance: 'ITEM_PERFORMANCE',
};
