import {FacebookProvider} from './facebook.provider';

describe('FacebookAds Provider', () => {
  let provider: FacebookProvider;

  beforeEach(() => {
    provider = new FacebookProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
