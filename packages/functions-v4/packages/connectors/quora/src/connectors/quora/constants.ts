import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {QuoraAccount} from '../../quora.account';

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

// quora currencyFields are in local currency, in units of one ten-thousandth of the local base currency
export function fixCurrencyFields(datum: any, currencyFields: string[]) {
  currencyFields.forEach(currencyField => {
    if (datum[currencyField]) {
      datum[currencyField] /= 10000;
    }
  });
}

export function reportLevel(fields: string[]): string {
  for (const level of ['AD', 'AD_SET', 'CAMPAIGN']) {
    if (quoraFields[level].filter(f => fields.includes(f)).length > 0) {
      // intersection check
      return level;
    }
  }
  return 'ACCOUNT';
}

export function getAdAccountsCurrency(account: QuoraAccount, id: string) {
  const adAccounts = account.accounts ?? [];
  const adAccount = adAccounts.find(a => a.id === id);
  return adAccount?.currency ?? 'USD';
}
