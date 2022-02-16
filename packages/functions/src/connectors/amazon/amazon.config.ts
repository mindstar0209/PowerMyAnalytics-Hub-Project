import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface AmazonAdsAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: {
    ads: string;
    account: string;
  }
}

export const amazonadsAuthenticationConfig: AmazonAdsAuthenticationConfig = {
  clientId: 'amzn1.application-oa2-client.9b0466e9c442412c8139b154f2e5d7ea',
  clientSecret: 'aeaca67afb2d62f1435767e9c9afbef4bc8cd05c646c9547c9fa91f1fa662f4b',
  tokenHost: 'https://api.amazon.com/auth/o2/',
  tokenPath: 'token',
  authorizationHost: 'https://www.amazon.com/',
  authorizationPath: 'ap/oa',
  authScope: 'profile advertising::campaign_management',
  apiUrl: {
    ads: 'https://advertising-api.amazon.com/v2/',
    account: 'https://api.amazon.com/user/profile'
  }
};

export interface AmazonAdsRegion {
  id: string;
  name: string;
  authorizationHostReplace: string;
  tokenHostReplace: string;
}

export const amazonAdsRegions: Dictionary<AmazonAdsRegion> = {
  'na': {
    id: 'na',
    name: 'North America (NA)',
    authorizationHostReplace: 'www',
    tokenHostReplace: '.com',
  },
  'eu': {
    id: 'eu',
    name: 'Europe (EU)',
    authorizationHostReplace: 'eu.account',
    tokenHostReplace: '.co.uk',
  },
  'fe': {
    id: 'fe',
    name: 'Far East (FE)',
    authorizationHostReplace: 'apac.account',
    tokenHostReplace: '.co.jp',
  }
};