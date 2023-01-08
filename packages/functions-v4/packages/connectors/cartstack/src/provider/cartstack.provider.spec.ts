import {CartStackProvider} from './cartstack.provider';

describe('CartStack Provider', () => {
  let provider: CartStackProvider;

  beforeEach(() => {
    provider = new CartStackProvider();
  });

  it('should create', () => {
    expect(provider).toBeTruthy();
  });
});
