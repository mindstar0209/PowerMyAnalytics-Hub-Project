import {ShareASaleProvider} from './shareasale.provider';

describe('ShareASale Provider', () => {
  let provider: ShareASaleProvider;

  beforeEach(() => {
    provider = new ShareASaleProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
