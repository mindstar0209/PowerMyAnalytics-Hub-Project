import {HubspotAPIClient} from './hubspot.api';
import {HubspotAccount} from '../hubspot.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {HubSpotAuth} from '../auth/hubspot.auth';
import * as httpErrors from 'http-errors';
import {formatDateRange} from '../connectors/hubspot/reports/utils';

describe('Hubspot API', () => {
  const auth = new HubSpotAuth();
  let account: HubspotAccount;
  let client: HubspotAPIClient;
  let start: string, end: string;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    HubspotAPIClient.rtdb = database();
    const accountSnapshot = await accountsService.get<HubspotAccount>('hubspot-1162114');
    account = await auth.getAccount(accountSnapshot);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    const dateRange = {
      start: startDate,
      end: new Date(),
    };
    const dr = formatDateRange(dateRange);
    start = dr.start;
    end = dr.end;
  }, 100000);

  beforeEach(() => {
    client = new HubspotAPIClient(account);
  });

  it('request should fail with invalid token', async () => {
    const badClient = new HubspotAPIClient({token: {access_token: 'meowmeowmeow'}} as unknown as HubspotAccount);

    await expect(
      badClient.me(
        'CKb45c6mMRIOggEAUAAAASIAAAB4AgEY5IP9AiC20ooEKP77DDIUuUSPsohu9Fbdb54sRkkTBlpTuNI6PwAxQEH_BwAAPACAAGDgeM4ohgAAYAAAABwAIDgAAADOw_83AQAAAIBn_B_mABDwAwAAAAAAAAAAAAACAAi4AkIU5P4fc36PhBZddaulhtMP_q5qb8hKA25hMVIAWgA'
      )
    ).rejects.toThrow(new httpErrors.Unauthorized('The access token is expired or invalid'));
  });

  it('should get account information', async () => {
    const res = await client.me(account.token.access_token);

    expect(res.id).toEqual('1162114');
    expect(res.name).toEqual('Miguel Schalkwijk - www.presult.nl');
    expect(res.email).toEqual('miguel@presult.nl');
    expect(res.photoURL).toBeNull();
    expect(res.domain).toEqual('www.presult.nl');
    expect(res.scopes).toEqual([
      'content',
      'social',
      'business-intelligence',
      'oauth',
      'forms',
      'tickets',
      'e-commerce',
      'crm.lists.read',
      'crm.objects.contacts.read',
      'crm.objects.custom.read',
      'crm.schemas.contacts.read',
      'crm.objects.companies.read',
      'crm.objects.deals.read',
      'crm.schemas.companies.read',
      'crm.schemas.deals.read',
      'crm.objects.owners.read',
    ]);
    expect(res.timezone).toEqual('Europe/Amsterdam');
    expect(res.currency).toEqual('EUR');
  });

  it('should get customObjects', async () => {
    const res = await client.getCustomObjects('line_items', {});

    expect(res).toBeDefined();
  });

  it('should get associations', async () => {
    const res = await client.getAssociations({});

    expect(res).toBeDefined();
  });

  it('should get companies', async () => {
    const res = await client.getCompanies({}, 0);

    expect(res).toBeDefined();
  });

  it('should get emailStatistics', async () => {
    const res = await client.getEmailStatistics(0);

    expect(res).toBeDefined();
  });

  it('should get forms', async () => {
    const res = await client.getForms(start, end);

    expect(res).toBeDefined();
  });

  it('should get formsDaily', async () => {
    const res = await client.getFormsDaily(start, end);

    expect(res).toBeDefined();
  });

  it('should get geo', async () => {
    const res = await client.getGeo();

    expect(res).toBeDefined();
  });

  it('should get landingPages', async () => {
    const res = await client.getLandingPages(start, end);

    expect(res).toBeDefined();
  });

  it('should get landingPagesDimensions', async () => {
    const res = await client.getLandingPagesDimensions(0);

    expect(res).toBeDefined();
  });

  it('should get formsDimensions', async () => {
    const res = await client.getFormsDimensions();

    expect(res).toBeDefined();
  });

  it('should get formReq', async () => {
    const res = await client.getFormReq('c13c4a76-bfa5-43bc-9dd8-9ccb1a98538e');

    expect(res).toBeDefined();
  });

  it('should get contacts', async () => {
    const res = await client.getContacts({}, 0);

    expect(res).toBeDefined();
  });

  it('should get pagesTotal', async () => {
    const res = await client.getPagesTotal(start, end);

    expect(res).toBeDefined();
  });

  it('should get contactLists', async () => {
    const res = await client.getContactLists(0);

    expect(res).toBeDefined();
  });

  it('should get utmReport', async () => {
    const res = await client.getUtmReport('campaign', start, end);

    expect(res).toBeDefined();
  });

  it('should get posts', async () => {
    const res = await client.getPosts();

    expect(res).toBeDefined();
  });

  it('should get sources', async () => {
    const res = await client.getSources(start, end);

    expect(res).toBeDefined();
  });

  it('should get owners', async () => {
    const res = await client.owners();

    expect(res).toBeDefined();
  });

  it('should get accessTokens', async () => {
    const res = await client.accessTokensRequest(account.token.access_token);

    expect(res).toBeDefined();
  });

  it('should get contactPersona', async () => {
    const res = await client.contactPersona();

    expect(res).toBeDefined();
  });

  it('should get dealOwners', async () => {
    const res = await client.dealOwners();

    expect(res).toBeDefined();
  });

  it('should get pipelineStages', async () => {
    const res = await client.pipelineStages('deals');

    expect(res).toBeDefined();
  });

  it('should get customObjects from account', async () => {
    const res = await client.customObjects(account);

    expect(res).toBeDefined();
  });
});
