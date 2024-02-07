import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MailchimpListGrowthReport, MailchimpListGrowthReportConfig} from './list_growth.report';

describe('Mailchimp List Growth report', () => {
  const account = {id: '33369841'} as unknown as MailchimpAccount;

  let report: MailchimpListGrowthReport;
  let dateRange: DateRange;
  let config: MailchimpListGrowthReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpListGrowthReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'list_growth', list_id: 'c9943fd9ae'};
    data = [
      {
        list_id: 'c9943fd9ae',
        month: '2022-08',
        existing: 0,
        imports: 0,
        optins: 0,
        subscribed: 29294,
        unsubscribed: 1841,
        reconfirm: 0,
        cleaned: 237,
        pending: 0,
        deleted: 2,
        transactional: 0,
      },
      {
        list_id: 'c9943fd9ae',
        month: '2022-07',
        existing: 0,
        imports: 0,
        optins: 0,
        subscribed: 28410,
        unsubscribed: 1765,
        reconfirm: 0,
        cleaned: 229,
        pending: 0,
        deleted: 2,
        transactional: 0,
      },
    ];
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    account.lists = [
      {id: '8a172b695f', name: 'Easy Call Tracker'},
      {id: 'c9943fd9ae', name: 'Hub Owner Notifications'},
    ];

    const queries = report.queries(account as any);
    expect(queries).toEqual([{list_id: '8a172b695f'}, {list_id: 'c9943fd9ae'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async listGrowthReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'listGrowthReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new MailchimpConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new MailchimpListGrowthReport(),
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

    expect(reportSpyOn).toHaveBeenCalledWith(config.list_id, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should have list id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].list_id).toBeDefined();
  });

  it('should have list name field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect('name' in res[0]).toBeTruthy();
  });

  it('should figure out list name field from account config', async () => {
    account.lists = [{id: 'c9943fd9ae', name: 'Hub Owner Notifications'}];

    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].name).toBeDefined();
  });

  it('should have month field as 6-letters yearMonth', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].month).toBeDefined();
    expect(/^\d{6}$/.test(res[0].month)).toBeTruthy();
  });

  it('should rename stats member count field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].stats_member_count).toBeDefined();
    expect(res[0].subscribed).not.toBeDefined();
  });
});
