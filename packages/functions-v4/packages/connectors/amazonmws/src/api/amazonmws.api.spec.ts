import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsAPIClient} from './amazonmws.api';
import {AmazonMwsAccount} from '../amazonmws.account';
import {AmazonMwsFeesReportConfig} from '../connectors/amazonmws/reports/fees.report';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DateRange} from '@pma/shared/interfaces/date-range';

describe('amazonmws offline tests', () => {
  let client: AmazonMwsAPIClient;
  let account: AmazonMwsAccount;
  let config: AmazonMwsFeesReportConfig;
  let dateRange: DateRange;

  const clientMock: any = {
    data: {
      FinancialEvents: {
        ShipmentEventList: [
          {
            sampleMetric: '123',
          },
        ],
      },
    },
    extras: [],
  };

  const market: any = {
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
    account = {token: 'some token', marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2']} as unknown as AmazonMwsAccount;
    client = new AmazonMwsAPIClient(account);
    dateRange = {start: new Date('2023-05-20'), end: new Date('2023-05-21')};
  });

  it('Should return only the correct stores', async () => {
    jest.spyOn(AmazonMwsAPIClient.prototype, 'request').mockImplementation(() => market);
    const userMarketplaces = await client.userMarketplaces();

    expect(!userMarketplaces.includes('A1MQXOICRS2Z7M')).toBeTruthy();
  });

  it('should dont have a pagination', async () => {
    jest.spyOn(AmazonMwsAPIClient.prototype, 'request').mockImplementation(() => clientMock);
    config = {type: 'fees', marketplace_id: 'A1AM78C64UM0Y8'};
    const otherParams = config.page
      ? {query: {NextToken: config.page}}
      : {
          query: {
            PostedAfter: toShortISO(dateRange.start),
            PostedBefore: toShortISO(dateRange.end),
          },
        };
    const res = await client.fees(otherParams);

    expect(res).toEqual(new DataResponse([{sampleMetric: '123'}], []));
  });
});
