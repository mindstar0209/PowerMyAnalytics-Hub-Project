import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface QuoraAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// redirectUri can be changed only via email support: ads-api-help@quora.com
// https://www.quora.com/ads/oauth_client_data
export const quoraAuthenticationConfig: QuoraAuthenticationConfig = {
  clientId: '67e8099fd5d0422289da695ba23ba001',
  clientSecret: 'gHtyShQ9EmLIB0Wpq-c-wB4fJi1abA85-4nvTqfIFJc=',
  tokenHost: 'https://www.quora.com/_/oauth/',
  tokenPath: 'token',
  authorizationPath: 'authorize',
  authScope: 'ads_read',
  apiUrl: 'https://api.quora.com/ads/v0/',
};

export const quoraRequiredFields = ['conversions']; // must be conversions because we always ask for conversionTypes and need it for the formulas

export const quoraFields: Dictionary<string[]> = {
  // allowed fields by the query level
  CAMPAIGN: ['campaignId', 'campaignName', 'status', 'dailyBudget', 'lifetimeBudget'],
  AD_SET: ['adSetId', 'adSetName', 'bidAmount'],
  AD: ['adId', 'adName', 'landingURL'],
};

export const quoraMetrics = ['clicks', 'conversions', 'impressions', 'spend', 'leadsGenerated', 'formCompletionRate'];
export const quoraConversionTypes = [
  'Generic',
  'AppInstall',
  'Purchase',
  'GenerateLead',
  'CompleteRegistration',
  'AddPaymentInfo',
  'AddToCart',
  'AddToWishlist',
  'InitiateCheckout',
  'Search',
];

export const quoraCurrencyFields = ['spend', 'dailyBudget', 'lifetimeBudget', 'bidAmount'];
