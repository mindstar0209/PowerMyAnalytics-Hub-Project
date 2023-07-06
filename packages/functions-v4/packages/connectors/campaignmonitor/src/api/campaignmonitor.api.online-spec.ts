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

  it('should get client from getClient method', async () => {
    const clients = await client.getClients();
    const client_id = clients[0].id;
    const clientInfo = await client.getClient(client_id);

    expect(client_id).toEqual('6a15598527185158b2690e852073291a');
    expect(clientInfo.BasicDetails.ClientID).toEqual(client_id);
    expect(clientInfo.BasicDetails.CompanyName).toEqual('Power My Analytics');
  });

  it('should get clients information', async () => {
    const clients = await client.getClients();

    expect(clients.every((datum: any) => datum['id'])).toBeDefined();
    expect(clients.every((datum: any) => datum['name'])).toBeDefined();
    expect(clients.length).toBeGreaterThan(0);
  });

  it('should get primaryContact information', async () => {
    const primaryContact = await client.getPrimaryContact();

    expect(primaryContact.EmailAddress).toBeDefined();
    expect(primaryContact.EmailAddress).toEqual(account.email);
  });

  it('should get PrimaryDetails information', async () => {
    const primaryEmail = 'chris.araldi@powermyanalytics.com';
    const primaryDetails = await client.getPrimaryDetails(primaryEmail);

    expect(primaryDetails.EmailAddress).toEqual(account.email);
    expect(primaryDetails.Name).toEqual(account.name);
  });

  it('should get lists information', async () => {
    const lists = await client.getLists('6a15598527185158b2690e852073291a');

    expect(lists).toBeDefined();
    expect(lists.every((datum: any) => datum['id'])).toBeDefined();
    expect(lists.every((datum: any) => datum['name'])).toBeDefined();
  });

  it('should get campaigns information', async () => {
    const campaigns = await client.getCampaigns('6a15598527185158b2690e852073291a');

    expect(campaigns.Results).toBeDefined();
    expect(campaigns.Results.every((datum: any) => datum['CampaignID'])).toBeDefined();
    expect(campaigns.Results.every((datum: any) => datum['Name'])).toBeDefined();
  });

  it('should get journeys information', async () => {
    const journeys = await client.getJourneys('6a15598527185158b2690e852073291a');

    expect(journeys).toBeDefined();
    expect(journeys.every((datum: any) => datum['id'])).toBeDefined();
    expect(journeys.every((datum: any) => datum['name'])).toBeDefined();
  });

  it('should get segments information', async () => {
    const segments = await client.getSegments('6a15598527185158b2690e852073291a');

    expect(segments).toBeDefined();
    expect(segments.every((datum: any) => datum['id'])).toBeDefined();
    expect(segments.every((datum: any) => datum['name'])).toBeDefined();
  });
});
