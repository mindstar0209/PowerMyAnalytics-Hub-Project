import {AmazonMWSAPIClient} from './amazonmws.api';
import {AmazonMWSAccount} from '../amazonmws.account';
import {AmazonMWSAuth} from '../auth/amazonmws.auth';

describe('amazonMWS API (offline)', () => {
  let client: AmazonMWSAPIClient;
  let account: AmazonMWSAccount;

  const userMarketplacesMock: any = {
    data: [
      {
        marketplace: {
          id: 'A1AM78C64UM0Y8',
          countryCode: 'MX',
          name: 'Amazon.com.mx',
          defaultCurrencyCode: 'MXN',
          defaultLanguageCode: 'es_MX',
          domainName: 'www.amazon.com.mx',
        },
        participation: {isParticipating: true, hasSuspendedListings: true},
      },
      {
        marketplace: {
          id: 'A1MQXOICRS2Z7M',
          countryCode: 'CA',
          name: 'SI CA Prod Marketplace',
          defaultCurrencyCode: 'CAD',
          defaultLanguageCode: 'en_CA',
          domainName: 'siprod.stores.amazon.ca',
        },
        participation: {isParticipating: true, hasSuspendedListings: false},
      },
    ],
  };

  beforeEach(() => {
    account = {token: 'some token', marketplace: 'ATVPDKIKX0DER'} as unknown as AmazonMWSAccount;
    client = new AmazonMWSAPIClient(account, AmazonMWSAuth.getClient(account));
  });

  it('should return only supported marketplaces', async () => {
    jest.spyOn(AmazonMWSAPIClient.prototype, 'request').mockImplementation(() => userMarketplacesMock);
    const userMarketplaces = await client.userMarketplaces();

    expect(userMarketplaces.includes('A1MQXOICRS2Z7M')).not.toBeTruthy();
    expect(userMarketplaces.length).toBeGreaterThan(0);
  });
});
