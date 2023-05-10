import {WooCommerceProvider} from './woocommerce.provider';

describe('WooCommerce Provider', () => {
  let provider: WooCommerceProvider;

  beforeEach(() => {
    provider = new WooCommerceProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
