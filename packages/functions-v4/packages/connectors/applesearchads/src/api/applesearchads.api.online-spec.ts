import {AppleSearchAdsAPIClient} from './applesearchads.api';
import {AppleSearchAdsAccount} from '../applesearchads.account';
import {AppleSearchAdsAuth} from '../auth/applesearchads.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';

describe('AppleSearchAds API', () => {
  let account = {} as AppleSearchAdsAccount;
  let client: AppleSearchAdsAPIClient;
  const auth = new AppleSearchAdsAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<AppleSearchAdsAccount>('applesearchads-2982550');
    account = await auth.getAccount(accountSnapshot);
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AppleSearchAdsAPIClient(account);
  });

  it('getUser should return correct values', async () => {
    const user = await client.getUser();
    console.log(user);
  }, 10000);

  fit('should return dimension report', async () => {
    const params: any = {
      pagination: {
        limit: 1000,
        offset: 0,
      },
    };
    const user = await client.dimensionsReport('campaigns/find', params);
    console.log(user);
  }, 10000);

  // TODO: test API methods
});
