import {AmazonMwsAPIClient} from './amazonmws.api';
import {AmazonMwsAccount} from '../amazonmws.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {AmazonMwsAuth} from '../auth/amazonmws.auth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {AmazonMwsFeesReportConfig} from '../connectors/amazonmws/reports/fees.report';

describe('AmazonMws API', () => {
  const auth = new AmazonMwsAuth();
  let account: AmazonMwsAccount;
  let client: AmazonMwsAPIClient;
  let dateRange: DateRange;
  let config: AmazonMwsFeesReportConfig;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<AmazonMwsAccount>('amazonmws-A101D3ANBZ4EWI');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-05-20'), end: new Date('2023-05-21')};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AmazonMwsAPIClient(account);
    config = {type: 'fees', page: '1'};
  });

  it('should get adGroup sd report', async () => {
    const otherParams = config.page
      ? {query: {NextToken: config.page}}
      : {
          query: {
            PostedAfter: toShortISO(dateRange.start),
            PostedBefore: toShortISO(dateRange.end),
          },
        };
    const fees = await client.fees(otherParams);

    expect(fees.data).toBeDefined();
  }, 500000);
});
