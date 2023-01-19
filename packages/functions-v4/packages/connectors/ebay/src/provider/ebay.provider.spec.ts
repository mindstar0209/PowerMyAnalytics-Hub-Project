import {EbayProvider} from './ebay.provider';

describe('Ebay Provider', () => {
  let provider: EbayProvider;

  beforeEach(() => {
    provider = new EbayProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
