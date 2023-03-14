import {WoocommerceProvider} from './woocommerce.provider';

describe('Woocommerce Provider', () => {
  let provider: WoocommerceProvider;

  beforeEach(() => {
    provider = new WoocommerceProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
