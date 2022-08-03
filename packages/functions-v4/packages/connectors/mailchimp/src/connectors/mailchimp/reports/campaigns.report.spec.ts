import {MailchimpCampaignsReport, MailchimpCampaignsReportConfig} from './campaigns.report';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';

const moment = require('moment-timezone');

describe('Mailchimp Campaigns report', () => {
  let reporter: MailchimpCampaignsReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpCampaignsReportConfig;
  let report: any[];

  beforeEach(() => {
    reporter = new MailchimpCampaignsReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns'};
    report = [
      {
        id: '820676c633',
        send_time: '2022-07-30T15:00:00+00:00',
        opens: {
          opens_total: 226,
          unique_opens: 171,
          open_rate: 0.24358974358974358,
          last_open: '2022-07-31T13:47:49+00:00'
        },
        list_stats: {
          sub_rate: 1239,
          unsub_rate: 72,
          open_rate: 43.23791020309037,
          click_rate: 2.679472669990518
        }
      },
      {
        id: '03c138ec97',
        send_time: '2022-07-01T16:26:38+00:00',
        opens: {
          opens_total: 4,
          unique_opens: 2,
          open_rate: 1,
          last_open: '2022-07-08T16:07:48+00:00'
        },
        list_stats: {sub_rate: 0, unsub_rate: 0, open_rate: 100, click_rate: 0},
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = reporter.queries(account as any);

    expect(queries).toEqual([{account_id: '33369841'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async campaignsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'campaignsReport');
  }

  testConnectorReport(new MailchimpConnector(), new MailchimpCampaignsReport(), () =>  setupMockReport(() => new DataResponse(report)));

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const report = await reporter.report(account, dateRange, config);

    expect(report).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const campaignsReportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const report = await reporter.report(account, dateRange, {...config, page: 1000});

    expect(campaignsReportSpyOn).toHaveBeenCalledWith(1000);

    expect(report).toEqual(new DataResponse([], extras));
  });

  it('should have campaign id field', async () => {
    setupMockReport(() => new DataResponse(report));

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].campaign_id).toBeDefined();
  });

  it('should convert list stats from numbers to percent', async () => {
    setupMockReport(() => new DataResponse(report));

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].list_stats.open_rate).toBeGreaterThanOrEqual(0);
    expect(campaignsReportData[0].list_stats.open_rate).toBeLessThanOrEqual(1);

    expect(campaignsReportData[0].list_stats.click_rate).toBeGreaterThanOrEqual(0);
    expect(campaignsReportData[0].list_stats.click_rate).toBeLessThanOrEqual(1);
  });

  it('should handle unique send time (#1030)', async () => {
    report[0].send_time = '';
    report[1].send_time = '-';
    setupMockReport(() => new DataResponse(report));

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].send_time).toEqual(null);
    expect(campaignsReportData[1].send_time).toEqual(null);
  });

  it('should handle datum with no open rate', async () => {
    delete report[0].opens.open_rate;
    setupMockReport(() => new DataResponse(report));

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].recipients.recipient_count).toEqual(0);
  });

  it('should apply timezone settings #1', async () => {
    setupMockReport(() => new DataResponse(report));

    account.timezone = 'Asia/Jerusalem';

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].send_time).toEqual(moment.tz(report[0].send_time, account.timezone).format().substr(0, 19));
  });

  it('should apply timezone settings #2', async () => {
    setupMockReport(() => new DataResponse(report));

    account.timezone = 'America/New_York';

    const campaignsReport = await reporter.report(account, dateRange, config);
    const campaignsReportData = campaignsReport.data;

    expect(campaignsReportData[0].send_time).toEqual(moment.tz(report[0].send_time, account.timezone).format().substr(0, 19));
  });
});
