import {AppleSearchAdsProvider} from './applesearchads.provider';

describe('AppleSearchAds Provider', () => {
  let provider: AppleSearchAdsProvider;

  beforeEach(() => {
    provider = new AppleSearchAdsProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
