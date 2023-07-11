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

  beforeEach(() => {
    account = {token: 'some token', marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2']} as unknown as AmazonMwsAccount;
    jest.spyOn(AmazonMwsAPIClient.prototype, 'request').mockImplementation(() => clientMock);
    client = new AmazonMwsAPIClient(account);
    dateRange = {start: new Date('2023-05-20'), end: new Date('2023-05-21')};
  });

  it('should dont have a pagination', async () => {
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

    expect(res).toEqual(
      new DataResponse(
        [
          {
            FinancialEvents: {
              ShipmentEventList: [
                {
                  sampleMetric: '123',
                },
              ],
            },
          },
        ],
        []
      )
    );
  });
});
