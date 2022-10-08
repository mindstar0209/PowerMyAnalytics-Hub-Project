import {PinterestProvider} from './pinterest.provider';

describe('Pinterest Provider', () => {
  let provider: PinterestProvider;

  beforeEach(() => {
    provider = new PinterestProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
