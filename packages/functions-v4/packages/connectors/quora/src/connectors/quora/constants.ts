import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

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
