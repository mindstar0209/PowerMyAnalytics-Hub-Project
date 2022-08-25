import {MailchimpListReportConfig, MailchimpListsReport} from './lists.report';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

const moment = require('moment-timezone');

describe('Mailchimp Lists report', () => {
  let report: MailchimpListsReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpListReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpListsReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'lists'};
    data = [
      {
        id: '8a172b695f',
        web_id: 940252,
        name: 'Easy Call Tracker',
        contact: {
          company: 'Power My Analytics',
          address1: '2497 Coolidge Ave',
          address2: '',
          city: 'Orlando',
          state: 'FL',
          zip: '32804-4811',
          country: 'US',
          phone: '8007463083',
        },
        permission_reminder: 'You received this message because you have an Easy Call Tracker account.',
        use_archive_bar: true,
        campaign_defaults: {
          from_name: 'Power My Analytics',
          from_email: 'contactus@powermyanalytics.com',
          subject: '',
          language: 'en',
        },
        notify_on_subscribe: '',
        notify_on_unsubscribe: '',
        date_created: '2021-07-26T20:09:41+00:00',
        list_rating: 0,
        email_type_option: false,
        subscribe_url_short: 'http://eepurl.com/hEF8-H',
        subscribe_url_long:
          'https://powermyanalytics.us9.list-manage.com/subscribe?u=c7b867364b24c80b47a8b7fba&id=8a172b695f',
        beamer_address: 'us9-93156b9002-e4ad37880f@inbound.mailchimp.com',
        visibility: 'prv',
        double_optin: false,
        has_welcome: false,
        marketing_permissions: false,
        stats: {
          member_count: 40,
          unsubscribe_count: 0,
          cleaned_count: 0,
          member_count_since_send: 0,
          unsubscribe_count_since_send: 0,
          cleaned_count_since_send: 0,
          campaign_count: 1,
          campaign_last_sent: '2021-07-26T20:36:41+00:00',
          merge_field_count: 4,
          avg_sub_rate: 0,
          avg_unsub_rate: 0,
          target_sub_rate: 0,
          open_rate: 50,
          click_rate: 0,
          last_sub_date: '2021-07-26T20:10:58+00:00',
          last_unsub_date: '',
        },
      },
      {
        id: 'a413ac3338',
        web_id: 858845,
        name: 'Product Updates',
        contact: {
          company: 'Power My Analytics',
          address1: '2497 Coolidge Ave',
          address2: '',
          city: 'Orlando',
          state: 'FL',
          zip: '32804-4811',
          country: 'US',
          phone: '',
        },
        permission_reminder:
          'You received this message because you signed up for product updates from Power My Analytics.',
        use_archive_bar: true,
        campaign_defaults: {
          from_name: 'Power My Analytics',
          from_email: 'contactus@powermyanalytics.com',
          subject: '',
          language: 'en',
        },
        notify_on_subscribe: '',
        notify_on_unsubscribe: '',
        date_created: '2019-01-16T15:30:34+00:00',
        list_rating: 3,
        email_type_option: false,
        subscribe_url_short: 'http://eepurl.com/gejwmf',
        subscribe_url_long:
          'https://powermyanalytics.us9.list-manage.com/subscribe?u=c7b867364b24c80b47a8b7fba&id=a413ac3338',
        beamer_address: 'us9-93156b9002-b3ee3ce8b8@inbound.mailchimp.com',
        visibility: 'pub',
        double_optin: false,
        has_welcome: false,
        marketing_permissions: false,
        stats: {
          member_count: 20223,
          unsubscribe_count: 2282,
          cleaned_count: 3250,
          member_count_since_send: 9,
          unsubscribe_count_since_send: 167,
          cleaned_count_since_send: 324,
          campaign_count: 22,
          campaign_last_sent: '2022-03-24T16:25:44+00:00',
          merge_field_count: 4,
          avg_sub_rate: 342,
          avg_unsub_rate: 53,
          target_sub_rate: 128,
          open_rate: 24.751267944462583,
          click_rate: 0.5718222528418877,
          last_sub_date: '2022-08-06T01:53:12+00:00',
          last_unsub_date: '2022-07-25T11:38:38+00:00',
        },
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '33369841'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async listsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'listsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MailchimpListsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should have list id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].list_id).toBeDefined();
  });

  it('should convert stats rates from numbers to percent', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    if ('stats' in res[0]) {
      expect(res[0].stats.open_rate).toBeGreaterThanOrEqual(0);
      expect(res[0].stats.open_rate).toBeLessThanOrEqual(1);

      expect(res[0].stats.click_rate).toBeGreaterThanOrEqual(0);
      expect(res[0].stats.click_rate).toBeLessThanOrEqual(1);
    }
  });

  it('should apply timezone settings #1 (Asia/Jerusalem)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'Asia/Jerusalem';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].date_created).toEqual(moment.tz(data[0].date_created, account.timezone).format().substr(0, 19));
  });

  it('should apply timezone settings #2 (America/New_York)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'America/New_York';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].date_created).toEqual(moment.tz(data[0].date_created, account.timezone).format().substr(0, 19));
  });
});
