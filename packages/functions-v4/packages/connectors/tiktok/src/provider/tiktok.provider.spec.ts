import {TikTokProvider} from './tiktok.provider';

describe('TikTok Provider', () => {
  let provider: TikTokProvider;

  beforeEach(() => {
    provider = new TikTokProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
