import {HubspotAPIClient} from './hubspot.api';
import {HubspotAccount} from '../hubspot.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {HubSpotAuth} from '../auth/hubspot.auth';
import * as httpErrors from 'http-errors';
import {createBody, formatDateRange} from '../connectors/hubspot/reports/utils';

describe('Hubspot API', () => {
  const auth = new HubSpotAuth();
  let account: HubspotAccount;
  let client: HubspotAPIClient;
  let start: string, end: string;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);
  const dateRange = {
    start: startDate,
    end: new Date(),
  };

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    HubspotAPIClient.rtdb = database();
    const accountSnapshot = await accountsService.get<HubspotAccount>('hubspot-25437283');
    account = await auth.getAccount(accountSnapshot);
  }, 100000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new HubspotAPIClient(account);
    const dr = formatDateRange(dateRange);
    start = dr.start;
    end = dr.end;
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

  it('should get custom object by id', async () => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 1742);
    const dateRange = {
      start: startDate,
      end: new Date(),
    };

    const body = createBody({type: 'tickets', filter: 'created'}, dateRange, [
      'hs_object_id',
      'createdate',
      'hs_createdate',
      'hs_lastmodifieddate',
      'closed_date',
      'hubspot_owner_id',
      'source_type',
      'hubspot_team_id',
      'hs_pipeline',
      'hs_pipeline_stage',
      'hs_ticket_category',
      'hs_ticket_priority',
      'hs_num_times_contacted',
      'hubspot_owner_assigneddate',
      'time_to_close',
      'time_to_first_agent_reply',
      'num_contacted_notes',
      'content',
      'subject',
      'hs_resolution',
      'hs_feedback_last_ces_rating',
      'hs_feedback_last_ces_follow_up',
      'hs_lastcontacted',
      'ticketId',
    ]);
    const res = await client.customObjectById('tickets', body);

    expect(res).toBeDefined();
  });

  it('should get associations', async () => {
    const res = await client.associations({});

    expect(res).toBeDefined();
  });

  it('should get companies', async () => {
    const res = await client.companies({}, 0);

    expect(res).toBeDefined();
  });

  it('should get email statistics', async () => {
    const res = await client.emailStatistics(0);

    expect(res).toBeDefined();
  });

  it('should get forms', async () => {
    const res = await client.forms(start, end);

    expect(res).toBeDefined();
  });

  it('should get forms daily', async () => {
    const res = await client.formsDaily(start, end);

    expect(res).toBeDefined();
  });

  it('should get geo', async () => {
    const res = await client.geo();

    expect(res).toBeDefined();
  });

  it('should get landing pages', async () => {
    const res = await client.landingPages(start, end);

    expect(res).toBeDefined();
  });

  it('should get landing pages dimensions', async () => {
    const res = await client.landingPagesDimensions(0);

    expect(res).toBeDefined();
  });

  it('should get forms dimensions', async () => {
    const res = await client.formsDimensions();

    expect(res).toBeDefined();
  });

  it('should get form req', async () => {
    const forms = await client.formsDimensions();

    const res = await client.formReq(forms.data[0].guid);

    expect(res).toBeDefined();
  });

  it('should get contacts', async () => {
    const res = await client.contacts({}, 0);

    expect(res).toBeDefined();
  });

  it('should get pages total', async () => {
    const res = await client.pagesTotal(start, end);

    expect(res).toBeDefined();
  });

  it('should get contact lists', async () => {
    const res = await client.contactLists(0);

    expect(res).toBeDefined();
  });

  it('should get utm by campaign', async () => {
    const res = await client.utm('campaign', start, end);

    expect(res).toBeDefined();
  });

  it('should get posts', async () => {
    const res = await client.posts();

    expect(res).toBeDefined();
  });

  it('should get sources', async () => {
    const res = await client.sources(start, end);

    expect(res).toBeDefined();
  });

  it('should get owners', async () => {
    const res = await client.owners();

    expect(res).toBeDefined();
  });

  it('should get accessTokens', async () => {
    const res = await client.accessTokens(account.token.access_token);

    expect(res).toBeDefined();
  });

  it('should get contact persona', async () => {
    const res = await client.contactPersona();

    expect(res).toBeDefined();
  });

  it('should get deal owners', async () => {
    const res = await client.dealOwners();

    expect(res).toBeDefined();
  });

  it('should get pipeline stages', async () => {
    const res = await client.pipelineStages('deals');

    expect(res).toBeDefined();
  });

  it('should get account custom objects', async () => {
    const res = await client.accountCustomObjects(account);

    expect(res).toBeDefined();
  });
  it('should get customObject', async () => {
    const res = await client.accountCustomObjects(account);
    const dateRange = {
      start: new Date('2022-01-01'),
      end: new Date(),
    };
    const customOjb = await client.customObject(account, dateRange, {
      fields: [
        'deal_hs_object_id',
        'createdate',
        'dealstage',
        'amount',
        'custom_obj_ceremonies',
        'hs_analytics_source',
        'hs_closed_amount',
      ],
      type: Object.keys(res)[0],
    });
    expect(customOjb).toBeDefined();
  });
});
