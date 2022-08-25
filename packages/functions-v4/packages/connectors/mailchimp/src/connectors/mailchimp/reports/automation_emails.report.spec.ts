import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MailchimpAutomationEmailsReport, MailchimpAutomationEmailsReportConfig} from './automation_emails.report';

const moment = require('moment-timezone');

describe('Mailchimp Automation emails report', () => {
  let report: MailchimpAutomationEmailsReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpAutomationEmailsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpAutomationEmailsReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'automation_emails', automation_id: '2175ff6dff'};
    data = [
      {
        id: '5c5fe253ac',
        web_id: 2867197,
        workflow_id: '2175ff6dff',
        position: 1,
        delay: {
          amount: 2,
          type: 'day',
          direction: 'after',
          action: 'signup',
          action_description: 'subscribed contacts join your audience ',
          full_description: '2 days after subscribed contacts join your audience ',
        },
        create_time: '2018-12-19T18:20:21+00:00',
        start_time: '2018-12-19T19:37:05+00:00',
        archive_url: 'http://eepurl.com/gbRsb9',
        status: 'paused',
        emails_sent: 0,
        send_time: '2018-12-19T19:38:03+00:00',
        content_type: 'html',
        needs_block_refresh: false,
        has_logo_merge_tag: false,
        recipients: {
          list_id: 'e9e97830b4',
          list_is_active: false,
          list_name: 'US customers',
          settings: {
            subject_line: '3 Reasons Analytics Importer is the Best Data Connector for Your Reports',
            title: 'Data Studio Educational',
            from_name: 'Power My Analytics',
            reply_to: 'contactus@powermyanalytics.com',
            authenticate: true,
            auto_footer: false,
            inline_css: false,
            auto_tweet: false,
            fb_comments: true,
            template_id: 0,
            drag_and_drop: false,
          },
          tracking: {
            opens: true,
            html_clicks: true,
            text_clicks: false,
            goal_tracking: false,
            ecomm360: false,
            google_analytics: 'AUTOMATION__1',
            clicktale: '',
          },
          trigger_settings: {
            workflow_type: '',
            workflow_title: '',
            runtime: [Object],
            workflow_emails_count: 0,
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
      },
      {
        id: 'f4a44904f7',
        web_id: 2867201,
        workflow_id: '2175ff6dff',
        position: 2,
        delay: {
          amount: 4,
          type: 'day',
          direction: 'after',
          action: 'previous_campaign_sent',
          action_description: 'subscribers are sent previous email',
          full_description: '4 days after subscribers are sent previous email',
        },
        create_time: '2018-12-19T18:20:21+00:00',
        start_time: '2018-12-19T19:37:05+00:00',
        archive_url: 'http://eepurl.com/gbRGw5',
        status: 'paused',
        emails_sent: 0,
        send_time: '2018-12-19T19:38:03+00:00',
        content_type: 'html',
        needs_block_refresh: false,
        has_logo_merge_tag: false,
        recipients: {
          list_id: 'e9e97830b4',
          list_is_active: false,
          list_name: 'US customers',
          settings: {
            subject_line: 'Reviews of Analytics Importer for Data Studio',
            title: 'Testimonials',
            from_name: 'Power My Analytics',
            reply_to: 'contactus@powermyanalytics.com',
            authenticate: true,
            auto_footer: false,
            inline_css: false,
            auto_tweet: false,
            fb_comments: true,
            template_id: 0,
            drag_and_drop: false,
          },
          tracking: {
            opens: true,
            html_clicks: true,
            text_clicks: false,
            goal_tracking: false,
            ecomm360: false,
            google_analytics: 'AUTOMATION__2',
            clicktale: '',
          },
          trigger_settings: {
            workflow_type: '',
            workflow_title: '',
            runtime: [Object],
            workflow_emails_count: 0,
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
      },
    ];
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    account.automations = [
      {id: '2175ff6dff', name: 'Data Studio Education Series'},
      {id: '598ec71cba', name: 'New Trial'},
    ];

    const queries = report.queries(account as any);
    expect(queries).toEqual([{automation_id: '2175ff6dff'}, {automation_id: '598ec71cba'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async automationEmailsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'automationEmailsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MailchimpAutomationEmailsReport(),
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

    expect(reportSpyOn).toHaveBeenCalledWith(config.automation_id, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should have email id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].email_id).toBeDefined();
  });

  it('should rename automation emails sent field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].automation_emails_sent).toBeDefined();
    expect(res[0].emails_sent).not.toBeDefined();
  });

  it('should handle empty string send_time field', async () => {
    data[0].send_time = '';
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].send_time).toBeNull();
  });

  it('should apply timezone settings #1 (Asia/Jerusalem)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'Asia/Jerusalem';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].send_time).toEqual(moment.tz(data[0].send_time, account.timezone).format().substr(0, 19));
  });

  it('should apply timezone settings #2 (America/New_York)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'America/New_York';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].send_time).toEqual(moment.tz(data[0].send_time, account.timezone).format().substr(0, 19));
  });
});
