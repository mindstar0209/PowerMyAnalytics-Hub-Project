import {BigcommerceProvider} from './bigcommerce.provider';

describe('Bigcommerce Provider', () => {
  let provider: BigcommerceProvider;

  beforeEach(() => {
    provider = new BigcommerceProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
