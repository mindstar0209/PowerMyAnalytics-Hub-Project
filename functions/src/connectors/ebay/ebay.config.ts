import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface EbayAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
  xmlApiUrl: string;
}

// TODO change redirectUri when going live (only 1 per app)
// https://developer.ebay.com/my/keys
export const ebayAuthenticationConfig: EbayAuthenticationConfig = {
  clientId: 'PMAIndus-Analytic-PRD-f246ab013-d26ccdf5',
  clientSecret: 'PRD-246ab01390f0-b29a-46da-9589-28a6',
  tokenHost: 'https://api.ebay.com/identity/v1/oauth2/',
  tokenPath: 'token',
  authorizationHost: 'https://auth.ebay.com/oauth2/',
  authorizationPath: 'authorize',
  authScope: 'https://api.ebay.com/oauth/api_scope https://api.ebay.com/oauth/api_scope/sell.marketing.readonly https://api.ebay.com/oauth/api_scope/sell.marketing https://api.ebay.com/oauth/api_scope/sell.inventory.readonly https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.account.readonly https://api.ebay.com/oauth/api_scope/sell.account https://api.ebay.com/oauth/api_scope/sell.fulfillment.readonly https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.analytics.readonly',
  redirectUri: 'PMA_Industries_-PMAIndus-Analyt-oeearg', // User Tokens -> RuName (eBay Redirect URL name)
  apiUrl: 'https://api.ebay.com/',
  xmlApiUrl: 'https://api.ebay.com/ws/api.dll',
};

// only available marketplaces for traffic report
// const ebayMarketplaces = ['EBAY_US', 'EBAY_DE', 'EBAY_GB', 'EBAY_AU'];
// Profile -> Site is the identifier for the ebay marketplace
// TODO it is not a complete solution, because of calls limit I ask only on one marketplace (ideally - ask about all - got empty array where no data).
export const ebayMarketplacesMap: Dictionary<string> = {
  'US': 'EBAY_US',
  'UK': 'EBAY_GB',
  'Germany': 'EBAY_DE',
  'Australia': 'EBAY_AU'
};
export const ebayTrafficMetrics: string[] = ['CLICK_THROUGH_RATE', 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE', 'LISTING_IMPRESSION_STORE',
  'LISTING_IMPRESSION_TOTAL', 'LISTING_VIEWS_SOURCE_DIRECT', 'LISTING_VIEWS_SOURCE_OFF_EBAY',
  'LISTING_VIEWS_SOURCE_OTHER_EBAY', 'LISTING_VIEWS_SOURCE_SEARCH_RESULTS_PAGE', 'LISTING_VIEWS_SOURCE_STORE',
  'LISTING_VIEWS_TOTAL', 'SALES_CONVERSION_RATE', 'TRANSACTION'];
