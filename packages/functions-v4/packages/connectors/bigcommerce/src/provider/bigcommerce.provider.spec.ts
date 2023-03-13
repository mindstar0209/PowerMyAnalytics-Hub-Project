import {BigCommerceProvider} from './bigcommerce.provider';

describe('BigCommerce Provider', () => {
  let provider: BigCommerceProvider;

  beforeEach(() => {
    provider = new BigCommerceProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
