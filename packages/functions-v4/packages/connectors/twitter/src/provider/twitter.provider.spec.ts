import {TwitterProvider} from './twitter.provider';

describe('Twitter Provider', () => {
  let provider: TwitterProvider;

  beforeEach(() => {
    provider = new TwitterProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
