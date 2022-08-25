import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MailchimpAutomationsReport, MailchimpAutomationsReportConfig} from './automations.report';

const moment = require('moment-timezone');

describe('Mailchimp Automations report', () => {
  let report: MailchimpAutomationsReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpAutomationsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpAutomationsReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'automations'};
    data = [
      {
        id: '2175ff6dff',
        create_time: '2018-12-19T18:20:20+00:00',
        start_time: '2018-12-19T19:37:05+00:00',
        status: 'paused',
        emails_sent: 0,
        recipients: {
          list_id: 'e9e97830b4',
          list_is_active: false,
          list_name: 'US customers',
        },
        settings: {
          title: 'Data Studio Education Series',
          from_name: 'Power My Analytics',
          reply_to: 'contactus@powermyanalytics.com',
          use_conversation: false,
          to_name: '',
          authenticate: true,
          auto_footer: false,
          inline_css: false,
        },
        tracking: {
          opens: true,
          html_clicks: true,
          text_clicks: false,
          goal_tracking: false,
          ecomm360: false,
          google_analytics: 'AUTOMATION__0',
          clicktale: '',
        },
        report_summary: {
          opens: 0,
          unique_opens: 0,
          open_rate: 0,
          clicks: 0,
          subscriber_clicks: 0,
          click_rate: 0,
        },
      },
      {
        id: '598ec71cba',
        create_time: '2020-03-10T17:45:33+00:00',
        start_time: '2020-10-18T17:18:53+00:00',
        status: 'paused',
        emails_sent: 22345,
        recipients: {
          list_id: 'c9943fd9ae',
          list_is_active: true,
          list_name: 'Hub Owner Notifications',
        },
        settings: {
          title: 'New Trial',
          from_name: 'Power My Analytics',
          reply_to: 'contactus@powermyanalytics.com',
          use_conversation: false,
          to_name: '',
          authenticate: true,
          auto_footer: false,
          inline_css: false,
        },
        tracking: {
          opens: true,
          html_clicks: true,
          text_clicks: false,
          goal_tracking: false,
          ecomm360: false,
          google_analytics: 'new_trial',
          clicktale: '',
        },
        report_summary: {
          opens: 14334,
          unique_opens: 8227,
          open_rate: 0.36981929335610897,
          clicks: 1160,
          subscriber_clicks: 751,
          click_rate: 0.03375887800053942,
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
      async automationsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'automationsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MailchimpAutomationsReport(),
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

  it('should have automation id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].automation_id).toBeDefined();
  });

  it('should rename automation emails sent field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].automation_emails_sent).toBeDefined();
    expect(res[0].emails_sent).not.toBeDefined();
  });

  it('should apply timezone settings #1 (Asia/Jerusalem)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'Asia/Jerusalem';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].start_time).toEqual(moment.tz(data[0].start_time, account.timezone).format().substr(0, 19));
  });

  it('should apply timezone settings #2 (America/New_York)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'America/New_York';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].start_time).toEqual(moment.tz(data[0].start_time, account.timezone).format().substr(0, 19));
  });
});
