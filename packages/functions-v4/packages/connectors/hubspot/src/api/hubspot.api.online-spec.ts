import {HubspotAPIClient} from './hubspot.api';
import {HubspotAccount} from '../hubspot.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {HubspotAuth} from '../auth/hubspot.auth';
import * as httpErrors from 'http-errors';
import {formatDateRange} from '../connectors/hubspot/reports/utils';
import fs from 'fs';

describe('Hubspot API', () => {
  HubspotAPIClient.rtdb = database();
  const auth = new HubspotAuth();
  let account: HubspotAccount;
  let client: HubspotAPIClient;
  const {start, end} = formatDateRange({start: new Date('2021-04-27'), end: new Date('2022-04-27')});

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<HubspotAccount>('hubspot-1162114');
    account = await auth.getAccount(accountSnapshot);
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

    expect(res.id).toEqual('d7648645-61d6-4332-9692-8bd7f44505aa');
    expect(res.name).toEqual('Landon Lemoine bento.net');
    expect(res.email).toEqual('landon@bento.net');
    expect(res.photoURL).toEqual(null);
    expect(res.domain).toEqual('bento.net');
    expect(res.scopes).toEqual(['contacts', 'content', 'business-intelligence', 'oauth']);
    expect(res.timezone).toEqual('US/Eastern');
    expect(res.currency).toEqual('USD');
    expect(res.owner).toEqual(null);
  });

  it('should get customObjects', async () => {
    const res = await client.getCustomObjects('', '', {});

    expect(res).toBeDefined();
  });

  it('should get associations', async () => {
    const res = await client.getAssociations({});

    expect(res).toBeDefined();
  });

  it('should get companies', async () => {
    const res = await client.getCompanies({}, 0);
    fs.writeFileSync('getCompanies_Report.json', JSON.stringify(res.data));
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
    const res = await client.getFormReq('123');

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

  it('should get customObjects', async () => {
    const res = await client.customObjects(account);

    expect(res).toBeDefined();
  });

  it('should get customObjects', async () => {
    const res = await client.customObjects(account);

    expect(res).toBeDefined();
  });
});
