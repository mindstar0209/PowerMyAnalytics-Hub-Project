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

  it('should get CampaignMonitorSubAccount from method clients', async () => {
    const clients = await client.clients();

    expect(clients.length).toBeGreaterThan(0);
    expect(clients[0].id).toEqual('6a15598527185158b2690e852073291a');
    expect(clients[0].name).toEqual('Power My Analytics');
    expect(clients[0].currency).toEqual('USD');
    expect(clients[0].lists).toBeDefined();
    expect(clients[0].campaigns).toBeDefined();
    expect(clients[0].journeys!).toBeDefined();
  }, 10000);

  it('should get clients information', async () => {
    const clients = await client.getClients();

    expect(clients.length).toBeGreaterThan(0);
    expect(clients.every((datum: any) => datum['id'])).toBeDefined();
    expect(clients.every((datum: any) => datum['name'])).toBeDefined();
  });

  it('should get primaryContact information', async () => {
    const primaryContact = await client.getPrimaryContact();

    expect(primaryContact.EmailAddress).toBeDefined();
    expect(primaryContact.EmailAddress).toEqual(account.email);
  });

  it('should get PrimaryDetails information', async () => {
    const primaryEmail = 'chris.araldi@powermyanalytics.com';
    const primaryDetails = await client.getPrimaryDetails(primaryEmail);

    expect(primaryDetails).toBeDefined();
    expect(primaryDetails.EmailAddress).toEqual(account.email);
    expect(primaryDetails.Name).toEqual(account.name);
  });

  it('should get lists information', async () => {
    const lists = await client.getListCampaignsJourneys('6a15598527185158b2690e852073291a', 'lists');

    expect(lists).toBeDefined();
    expect(lists.data.every((datum: any) => datum['id'])).toBeDefined();
    expect(lists.data.every((datum: any) => datum['name'])).toBeDefined();
  });

  it('should get campaigns information', async () => {
    const campaigns = await client.getListCampaignsJourneys('6a15598527185158b2690e852073291a', 'campaigns');

    console.log('logging campaigns from API tests', campaigns);
    expect(campaigns.data.Results).toBeDefined();
    expect(campaigns.data.Results.every((datum: any) => datum['CampaignID'])).toBeDefined();
    expect(campaigns.data.Results.every((datum: any) => datum['Name'])).toBeDefined();
  });

  it('should get journeys information', async () => {
    const journeys = await client.getListCampaignsJourneys('6a15598527185158b2690e852073291a', 'journeys');

    expect(journeys).toBeDefined();
    expect(journeys.data.every((datum: any) => datum['id'])).toBeDefined();
    expect(journeys.data.every((datum: any) => datum['name'])).toBeDefined();
  });
  //
  // fit('should get campaigns dimensions report', async () => {
  //   const campaignsDimensions = await client.getListCampaignsJourneys('6a15598527185158b2690e852073291a', 'campaigns');
  //   console.log('logging campaignsDimensions report from API tests',campaignsDimensions.data);
  //
  //   expect(campaignsDimensions).toBeDefined();
  // });
});
