import {CampaignMonitorAPIClient} from './campaignmonitor.api';
import {CampaignMonitorAccount} from '../campaignmonitor.account';
import {CampaignMonitorAuth} from '../auth/campaignmonitor.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';

describe('CampaignMonitor API', () => {
  let account = {} as CampaignMonitorAccount;
  // let adAccount: CampaignMonitorSubAccount;
  let client: CampaignMonitorAPIClient;
  const auth = new CampaignMonitorAuth();

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('campaignmonitor-chris-araldi@powermyanalytics-com');
    account = await auth.getAccount(accountSnapshot);
    // adAccount = {id: '123', name: 'Test Account', currency: 'USD'};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new CampaignMonitorAPIClient(account);
  });

  it('request should fail with invalid token client credentials', async () => {
    const badClient = new CampaignMonitorAPIClient({token: {access_token: '123'}} as unknown as CampaignMonitorAccount);
    await expect(badClient.getPrimaryDetails('')).rejects.toThrow(
      new httpErrors.Unauthorized('50: Must supply a valid HTTP Basic Authorization header')
    );
  });

  it('should get Clients information', async () => {
    const primaryEmail = 'chris.araldi@powermyanalytics.com';
    const me = await client.getPrimaryDetails(primaryEmail);

    console.log('logging account from tests', account);
    console.log('logging me from tests', me);
    expect(me.id).toEqual(account.id);
    expect(me.name).toEqual(account.name);
  });
});
