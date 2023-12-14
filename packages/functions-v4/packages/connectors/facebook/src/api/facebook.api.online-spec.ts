import {FacebookAdsAPIClient} from './facebook.api';
import {FacebookAdsAccount} from '../facebook.account';

describe('FacebookAds API', () => {
  const account = {} as FacebookAdsAccount;

  let client: FacebookAdsAPIClient;
  beforeEach(() => {
    client = new FacebookAdsAPIClient(account);
  });

  // TODO: test API methods
});
