import {
  MailchimpCampaignsDimensionsReport,
  MailchimpCampaignsDimensionsReportConfig,
} from './campaigns_dimensions.report';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

const moment = require('moment-timezone');

describe('Mailchimp Campaigns Dimensions report', () => {
  let report: MailchimpCampaignsDimensionsReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpCampaignsDimensionsReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpCampaignsDimensionsReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns_dimensions'};
    data = [
      {
        id: '00516ab2e3',
        web_id: 4496728,
        type: 'variate',
        create_time: '2021-04-03T14:27:01+00:00',
        archive_url: 'http://eepurl.com/huYMl1',
        long_archive_url: 'https://us9.campaign-archive.com/?u=c7b867364b24c80b47a8b7fba&id=00516ab2e3',
        status: 'sent',
        send_time: '2021-04-05T14:00:00+00:00',
        content_type: 'template',
        needs_block_refresh: false,
        resendable: false,
        settings: {
          preview_text: 'Savvy marketers can save a ton by comparing prices.',
          title: 'Supermetrics pricing',
          use_conversation: false,
          to_name: '',
          folder_id: '',
          authenticate: true,
          auto_footer: false,
          inline_css: false,
          auto_tweet: false,
          fb_comments: false,
          timewarp: false,
          template_id: 0,
          drag_and_drop: false,
        },
        tracking: {
          opens: true,
          html_clicks: true,
          text_clicks: false,
          goal_tracking: false,
          ecomm360: false,
          google_analytics: 'competitor_pricing',
          clicktale: '',
        },
      },
      {
        id: '01d0844fec',
        web_id: 2961949,
        type: 'regular',
        create_time: '2019-05-08T23:31:42+00:00',
        archive_url: 'http://eepurl.com/gqA-Qn',
        long_archive_url:
          'https://mailchi.mp/66a2a65e9221/analytics-importer-update-facebook-ads-insights-for-data-studio-2961949',
        status: 'sent',
        send_time: '2019-05-09T00:09:08+00:00',
        content_type: 'html',
        needs_block_refresh: false,
        resendable: false,
        settings: {
          subject_line: 'Analytics Importer Update: Instagram for Data Studio',
          preview_text:
            'Improvements were made to Analytics Importer today (5/8/19) that may affect your Instagram reports using our data connector.',
          title: 'Analytics Importer Update: Instagram',
          from_name: 'Power My Analytics',
          reply_to: 'contactus@powermyanalytics.com',
          use_conversation: false,
          to_name: '',
          folder_id: '',
          authenticate: true,
          auto_footer: false,
          inline_css: false,
          auto_tweet: false,
          fb_comments: true,
          timewarp: false,
          template_id: 0,
          drag_and_drop: false,
        },
        tracking: {
          opens: true,
          html_clicks: true,
          text_clicks: false,
          goal_tracking: false,
          ecomm360: false,
          google_analytics: '',
          clicktale: '',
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
      async campaignsDimensionsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'campaignsDimensionsReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MailchimpCampaignsDimensionsReport(),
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

  it('should have campaign id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].campaign_id).toBeDefined();
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].settings).not.toBeDefined();
    expect(res[0].tracking).not.toBeDefined();
  });

  it('should handle unique send time (#1030)', async () => {
    data[0].send_time = '';
    data[1].send_time = '-';
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].send_time).toEqual(null);
    expect(res[1].send_time).toEqual(null);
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
