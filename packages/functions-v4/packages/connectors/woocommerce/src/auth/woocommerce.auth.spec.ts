import {WoocommerceAuth} from './woocommerce.auth';

describe('WoocommerceAuth', () => {
  // let api: WoocommerceAPIClient;
  let auth: WoocommerceAuth;

  beforeEach(() => {
    auth = new WoocommerceAuth();
  });

  it('should throw error for missing account token', () => {
    expect(() => WoocommerceAuth.getClient({})).toThrow(new Error('Missing account token'));
  });

  it('should create', () => {
    expect(auth).toBeTruthy();
  });

  it('should get the correct account object', async () => {
    const account = await auth.account({siteAddress: 'some-address'});

    expect(account).toBeDefined();
    expect(account.id).toEqual('some-address');
    expect(account.name).toEqual('some-address');
  });
});
