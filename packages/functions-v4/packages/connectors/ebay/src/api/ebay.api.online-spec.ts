import {EbayAPIClient} from './ebay.api';
import {EbayAccount} from '../ebay.account';

describe('Ebay API', () => {
  // ebay-greekinternetmarket
  const account = {
    token: {
      access_token:
        'v^1.1#i^1#f^0#r^0#p^3#I^3#t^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',
      site: 'ebay-greekinternetmarket',
    },
  } as unknown as EbayAccount;

  let client: EbayAPIClient;

  beforeEach(() => {
    client = new EbayAPIClient(account);
    //dateRange = {start: new Date('2020-01-01'), end: new Date()};
  });

  it('request should fail with wrong access token', async () => {
    const badClient = new EbayAPIClient({
      token: {
        access_token: account.token.access_token,
        id: account.token.id,
      },
    } as unknown as EbayAccount);
    await expect(badClient.me()).rejects.toThrow();
  });
});
