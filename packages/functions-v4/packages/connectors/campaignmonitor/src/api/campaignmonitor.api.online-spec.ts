import {CampaignMonitorAPIClient} from './campaignmonitor.api';
import {CampaignMonitorAccount} from '../campaignmonitor.account';
import {CampaignMonitorAuth} from '../auth/campaignmonitor.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import * as httpErrors from 'http-errors';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('CampaignMonitor API', () => {
  let account = {} as CampaignMonitorAccount;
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

  it('request should fail with invalid access_token', async () => {
    const badClient = new CampaignMonitorAPIClient({token: {access_token: '123'}} as unknown as CampaignMonitorAccount);
    await expect(badClient.getPrimaryDetails('')).rejects.toThrow(
      new httpErrors.Unauthorized('50: Must supply a valid HTTP Basic Authorization header')
    );
  });

  it('should get CampaignMonitor sub-accounts', async () => {
    const clients = await client.clients();

    expect(clients.length).toBeGreaterThan(0);
  }, 10000);

  it('should get clients', async () => {
    const clients = await client.getClients();

    expect(clients.length).toBeGreaterThan(0);
    expect(clients.every((datum: any) => datum['id'])).toBeDefined();
    expect(clients.every((datum: any) => datum['name'])).toBeDefined();
  });

  it('should get client details', async () => {
    const clientDetails = await client.getClientDetails(account.clients![0].id);

    expect(clientDetails).toBeDefined();
    expect(clientDetails.BasicDetails.ClientID).toBeDefined();
  });

  it('should get primary contact', async () => {
    const primaryContact = await client.getPrimaryContact();

    expect(primaryContact.EmailAddress).toBeDefined();
    expect(primaryContact.EmailAddress).toEqual(account.email);
  });

  it('should get primary details', async () => {
    const primaryEmail = account.email;
    const primaryDetails = await client.getPrimaryDetails(primaryEmail!);

    expect(primaryDetails).toBeDefined();
  });

  it('should get lists', async () => {
    const lists = await client.getLists(account.clients![0].id);

    expect(lists).toBeDefined();
    expect(lists.data.every((datum: any) => datum.id)).toBeDefined();
    expect(lists.data.every((datum: any) => datum.name)).toBeDefined();
  });

  it('should get campaigns', async () => {
    const campaigns = await client.getCampaignsSync(account.clients![0].id);

    expect(campaigns.data).toBeDefined();
    expect(campaigns.data.every((datum: any) => datum.CampaignID)).toBeDefined();
    expect(campaigns.data.every((datum: any) => datum.Name)).toBeDefined();
  });

  it('should get journeys', async () => {
    const journeys = await client.getJourneys(account.clients![0].id);

    expect(journeys).toBeDefined();
    expect(journeys.data.every((datum: any) => datum.id)).toBeDefined();
    expect(journeys.data.every((datum: any) => datum.name)).toBeDefined();
  });

  it('should get list report', async () => {
    const listReport = await client.listReport(account.clients![0].lists![0]);

    expect(listReport).toBeDefined();
  });

  it('should get campaigns', async () => {
    const campaigns = await client.getCampaigns(account.clients![0].id, {
      sentFromDate: '2020-01-01',
      sentToDate: '2023-09-14',
      page: 1,
    });

    expect(campaigns.data).toBeDefined();
    expect(campaigns.data.every((datum: any) => datum.CampaignID)).toBeDefined();
    expect(campaigns.data.every((datum: any) => datum.SentDate)).toBeDefined();
  });

  it('should get campaign report', async () => {
    const campaignReport = await client.campaignReport(account.clients![0].campaigns![0]);

    expect(campaignReport).toBeDefined();
  });

  it('should get journey report', async () => {
    const automationReport = await client.journeyReport(account.clients![0].journeys![0]);

    expect(automationReport).toBeDefined();
    expect(automationReport).toBeInstanceOf(DataResponse);
  });
});
