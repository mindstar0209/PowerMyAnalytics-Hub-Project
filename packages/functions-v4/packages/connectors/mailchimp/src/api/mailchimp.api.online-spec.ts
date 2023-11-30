import {MailchimpAPIClient} from './mailchimp.api';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {MailchimpAuth} from '../auth/mailchimp.auth';
import {MailchimpAccount} from '../mailchimp.account';

describe('Mailchimp API', () => {
  const auth = new MailchimpAuth();
  let client: MailchimpAPIClient;
  let account: MailchimpAccount;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get<MailchimpAccount>('mailchimp-70467269');
    account = await auth.getAccount(accountSnapshot);
  }, 15000);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new MailchimpAPIClient(account.token['access_token']).setDC(account.metadata.dc);
  });

  // function - returns true if report doesn't contain excluded fields
  const isExcludeFields = (data: any[], fields: string[]) =>
    data.every((datum: any) => fields.every(key => !(key in datum)));

  it('should get correct account metadata', async () => {
    const dcSpy = jest.spyOn(client, 'setDC');

    const metadata = await client.metadata();
    const metadataLogin = metadata.login as any;
    expect(metadata.dc).toEqual(account.metadata.dc);
    expect(metadata.user_id).toEqual(70467269);
    expect(metadataLogin.email).toEqual('promotions@greekmarket.com');
    expect(metadata.accountname).toEqual('Greek Market');
    expect(metadataLogin.avatar).toEqual(
      'http://gallery.mailchimp.com/6e8c5b4a8e225fa7017f825b9/avatar/GreekMarketLogo.jpg'
    );

    expect(dcSpy).toHaveBeenCalledWith(account.metadata.dc);
  }, 10000);

  it('should get account timezone', async () => {
    const me = await client.me();

    expect(me.account_timezone).toEqual('America/New_York');
  }, 10000);

  it('should get unsubscribes report for a non-existing campaign should be not found', async () => {
    const report = client.unsubscribesReport('1234');

    await expect(report).rejects.toThrow();
  }, 10000);

  it('should get empty report for insane page number', async () => {
    const report = await client.listsReport(1000000);

    expect(report.data).toEqual([]);
  }, 10000);

  it('should get report page up to max number of entities', async () => {
    const automations = await client.automations();
    const report = await client.automationEmailsReport(automations[0].id);

    expect(report.data.length).toBeLessThanOrEqual(1000);
  }, 10000);

  it('should get lists report without excluded fields', async () => {
    const report = await client.listsReport();

    expect(isExcludeFields(report.data, ['modules', '_links'])).toBeTruthy();
  }, 10000);

  it('should get campaigns report without excluded fields', async () => {
    const report = await client.campaignsReport();

    expect(isExcludeFields(report.data, ['timeseries', '_links'])).toBeTruthy();
  }, 10000);

  it('should get unsubscribes report report without excluded fields', async () => {
    const campaigns = await client.campaigns();
    const report = await client.unsubscribesReport(campaigns[0].id);

    expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get automations report report without excluded fields', async () => {
    const report = await client.automationsReport();

    expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get automation emails report report without excluded fields', async () => {
    const automations = await client.automations();
    const report = await client.automationEmailsReport(automations[0].id);

    expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get customer journeys report without excluded fields', async () => {
    const journeys = await client.customerJourneys();
    if (journeys.length > 0) {
      const report = await client.customerJourneysReport(journeys[0].id);

      expect(isExcludeFields(report.data.steps, ['action_settings'])).toBeTruthy();
    }
    expect(journeys).toBeDefined();
  }, 10000);

  it('should get list growth report report without excluded fields', async () => {
    const lists = await client.lists();
    const report = await client.listGrowthReport(lists[0].id);

    expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get campaigns dimensions report report without excluded fields', async () => {
    const report = await client.campaignsDimensionsReport();

    expect(
      isExcludeFields(report.data, [
        'emails_sent',
        'recipients',
        'variate_settings',
        'rss_opts',
        'ab_split_opts',
        'social_card',
        'report_summary',
        'delivery_status',
        '_links',
      ])
    ).toBeTruthy();
  }, 10000);

  it('should get landing pages report without excluded fields', async () => {
    const report = await client.landingPagesReport();

    expect(isExcludeFields(report.data, ['signup_tags', 'timeseries', '_links'])).toBeTruthy();
  }, 10000);

  it('should get lists for config', async () => {
    const data = await client.lists();

    expect(data.every(datum => 'id' in datum)).toBeTruthy();
    expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);

  it('should get campaigns for config', async () => {
    const data = await client.campaigns();

    expect(data.every(datum => 'id' in datum)).toBeTruthy();
    expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);

  it('should get automations for config', async () => {
    const data = await client.automations();

    expect(data.every(datum => 'id' in datum)).toBeTruthy();
    expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);

  it('should get automations customerJourneys', async () => {
    const data = await client.customerJourneys();

    expect(data.every(datum => 'id' in datum)).toBeTruthy();
    expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);
});
