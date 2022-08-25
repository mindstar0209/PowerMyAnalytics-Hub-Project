import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MailchimpLandingPagesReport, MailchimpLandingPagesReportConfig} from './landing_pages.report';

const moment = require('moment-timezone');

describe('Mailchimp Landing pages report', () => {
  let report: MailchimpLandingPagesReport;
  let account: MailchimpAccount;
  let dateRange: DateRange;
  let config: MailchimpLandingPagesReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpLandingPagesReport();
    account = {id: '33369841'} as unknown as MailchimpAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'landing_pages'};
    data = [
      {
        day: '2022-08-14',
        landing_page_id: '0300a7d4e1f0',
        landing_page_name: 'Home',
        title: 'Home',
        url: 'https://us9.campaign-archive.com/pages?u=c7b867364b24c80b47a8b7fba&id=0300a7d4e1f0',
        published_at: '2021-03-18T17:20:07',
        unpublished_at: '',
        status: 'published',
        list_id: 'a413ac3338',
        visits: 0,
        clicks: 0,
        web_id: 5748,
        list_name: 'Product Updates',
      },
      {
        day: '2022-08-14',
        landing_page_id: '0300afd4e1f0',
        landing_page_name: 'Preference Center for 858845',
        title: 'powermyanalytics.mailchimpsites.com',
        url: 'https://us9.campaign-archive.com/pages?u=c7b867364b24c80b47a8b7fba&id=0300afd4e1f0',
        published_at: '2021-05-10T11:31:26',
        unpublished_at: '',
        status: 'published',
        list_id: 'a413ac3338',
        visits: 1,
        clicks: 0,
        web_id: 5756,
        list_name: 'Product Updates',
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '33369841'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async landingPagesReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'landingPagesReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MailchimpLandingPagesReport(),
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

  it('should have landing page id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].landing_page_id).toBeDefined();
  });

  it('should rename landing page name field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].landing_page_name).toBeDefined();
    expect(res[0].name).not.toBeDefined();
  });

  it('should rename landing page name field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].landing_page_name).toBeDefined();
    expect(res[0].name).not.toBeDefined();
  });

  // TODO ask Amit - who is using snapshotDateColumn? , add to other lifetime reports (there are lifetime reports that use datetime)
  it('should have short ISO date field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(/^\d{4}-\d{2}-\d{2}$/.test(res[0][report.dateColumns[0]])).toBeTruthy();
  });

  it('should apply timezone settings #1 (Asia/Jerusalem)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'Asia/Jerusalem';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].published_at).toEqual(moment.tz(data[0].published_at, account.timezone).format().substr(0, 19));
  });

  it('should apply timezone settings #2 (America/New_York)', async () => {
    setupMockReport(() => new DataResponse(data));

    account.timezone = 'America/New_York';

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].published_at).toEqual(moment.tz(data[0].published_at, account.timezone).format().substr(0, 19));
  });
});
