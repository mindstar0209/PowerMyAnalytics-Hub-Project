import {AppleSearchAdsAPIClient} from './applesearchads.api';
import {AppleSearchAdsAccount} from '../applesearchads.account';

describe('AppleSearchAds API', () => {
  const account = {} as AppleSearchAdsAccount;

  let client: AppleSearchAdsAPIClient;
  beforeEach(() => {
    client = new AppleSearchAdsAPIClient(account);
  });

  // TODO: test API methods
});
