import {FacebookAdsProvider} from './facebook.provider';

describe('FacebookAds Provider', () => {
  let provider: FacebookAdsProvider;

  beforeEach(() => {
    provider = new FacebookAdsProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
