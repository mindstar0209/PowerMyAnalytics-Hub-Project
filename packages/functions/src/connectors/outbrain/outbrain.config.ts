import {CredentialsAuthenticationConfig} from '../base/base.oauth.credentials';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface OutbrainAuthenticationConfig extends CredentialsAuthenticationConfig {
  apiUrl: string;
}

export const outbrainAuthenticationConfig: OutbrainAuthenticationConfig = {
  tokenHost: 'https://api.outbrain.com/amplify/v0.1/',
  tokenPath: 'login',
  apiUrl: 'https://api.outbrain.com/amplify/v0.1/',
};

export const outbrainConversionTypeOptions: Dictionary<string> = {
  '': 'Conversion Date (Default)',
  true: 'Click Date',
};

export const outbrainCustomMetrics: string[] = [
  'totalConversions',
  'conversions',
  'viewConversions',
  'totalSumValue',
  'sumValue',
  'viewSumValue',
];
export const outbrainFormulas: string[] = [
  'ctr',
  'ecpc',
  'conversionRate',
  'viewConversionRate',
  'cpa',
  'totalCpa',
  'totalAverageValue',
  'averageValue',
  'viewAverageValue',
  'roas',
  'totalRoas',
];
