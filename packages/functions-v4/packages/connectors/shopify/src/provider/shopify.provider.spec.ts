import {ShopifyProvider} from './shopify.provider';

describe('Shopify Provider', () => {
  let provider: ShopifyProvider;

  beforeEach(() => {
    provider = new ShopifyProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
