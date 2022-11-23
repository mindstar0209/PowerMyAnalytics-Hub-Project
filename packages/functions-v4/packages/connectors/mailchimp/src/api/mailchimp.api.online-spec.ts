import {MailchimpAPIClient} from './mailchimp.api';

describe('Mailchimp API', () => {
  const account = {
    accessToken: 'ecb118d9c328199ab8c51e3ccfee6677',
    dc: 'us9',
  };

  // function - returns true if report doesn't contain excluded fields
  const isExcludeFields = (data: any[], fields: string[]) =>
    data.every((datum: any) => fields.every(key => !(key in datum)));

  it('should get correct account metadata', async () => {
    const client = new MailchimpAPIClient(account.accessToken);

    const dcSpy = jest.spyOn(client, 'setDC');

    const metadata = await client.metadata();
    const metadataLogin = metadata.login as any;
    expect(metadata.dc).toEqual(account.dc);
    expect(metadata.user_id).toEqual(33369841);
    expect(metadataLogin.email).toEqual('amitmoryossef@gmail.com');
    expect(metadata.accountname).toEqual('Power My Analytics');
    expect(metadataLogin.avatar).toEqual(null);

    expect(dcSpy).toHaveBeenCalledWith(account.dc);
  }, 10000);

  it('should get account timezone', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const me = await client.me();
    expect(me.account_timezone).toEqual('America/New_York');
  }, 10000);

  it('should get unsubscribes report for a non-existing campaign should be not found', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = client.unsubscribesReport('1234');
    await expect(report).rejects.toThrow();
  }, 10000);

  it('should get empty report for insane page number', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.listsReport(1000000);
    await expect(report.data).toEqual([]);
  }, 10000);

  it('should get report page up to max number of entities', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const automations = await client.automations();
    const report = await client.automationEmailsReport(automations[0].id);
    await expect(report.data.length).toBeLessThanOrEqual(1000);
  }, 10000);

  it('should get lists report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.listsReport();
    await expect(isExcludeFields(report.data, ['modules', '_links'])).toBeTruthy();
  }, 10000);

  it('should get campaigns report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.campaignsReport();
    await expect(isExcludeFields(report.data, ['timeseries', '_links'])).toBeTruthy();
  }, 10000);

  it('should get unsubscribes report report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const campaigns = await client.campaigns();
    const report = await client.unsubscribesReport(campaigns[0].id);
    await expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get automations report report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.automationsReport();
    await expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get automation emails report report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const automations = await client.automations();
    const report = await client.automationEmailsReport(automations[0].id);
    await expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get list growth report report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const lists = await client.lists();
    const report = await client.listGrowthReport(lists[0].id);
    await expect(isExcludeFields(report.data, ['_links'])).toBeTruthy();
  }, 10000);

  it('should get campaigns dimensions report report without excluded fields', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.campaignsDimensionsReport();
    await expect(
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
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const report = await client.landingPagesReport();
    await expect(isExcludeFields(report.data, ['signup_tags', 'timeseries', '_links'])).toBeTruthy();
  }, 10000);

  it('should get lists for config', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const data = await client.lists();
    await expect(data.every(datum => 'id' in datum)).toBeTruthy();
    await expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);

  it('should get campaigns for config', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const data = await client.campaigns();
    await expect(data.every(datum => 'id' in datum)).toBeTruthy();
    await expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);

  it('should get automations for config', async () => {
    const client = new MailchimpAPIClient(account.accessToken).setDC(account.dc);

    const data = await client.automations();
    await expect(data.every(datum => 'id' in datum)).toBeTruthy();
    await expect(data.every(datum => 'name' in datum)).toBeTruthy();
  }, 10000);
});
