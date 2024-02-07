import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MailchimpUnsubscribesReport, MailchimpUnsubscribesReportConfig} from './unsubscribes.report';

describe('Mailchimp Unsubscribes report', () => {
  const account = {id: '33369841', metadata: {role: 'admin'}} as unknown as MailchimpAccount;

  let report: MailchimpUnsubscribesReport;
  let dateRange: DateRange;
  let config: MailchimpUnsubscribesReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpUnsubscribesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'unsubscribes', campaign_id: '03c138ec97'};
    data = [
      {
        email_id: '0767edf195151b75b3ae1fe99b6e9ec5',
        email_address: 'natachagj@gmail.com',
        vip: false,
        timestamp: '2022-06-10T13:38:26+00:00',
        reason: 'None given',
        campaign_id: '294f65d4ce',
        list_id: 'a413ac3338',
        list_is_active: true,
      },
      {
        email_id: 'ffe55d8a1b688fb8cd531b04711e6453',
        email_address: 'actmarketing@tjandersgroup.com',
        vip: false,
        timestamp: '2022-06-07T20:50:21+00:00',
        reason: 'None given',
        campaign_id: '294f65d4ce',
        list_id: 'a413ac3338',
        list_is_active: true,
      },
    ];
  });

  it('should error when account role is not allowed', async () => {
    const accountWithFakeRole = {id: '33369841', metadata: {role: '1234'}} as unknown as MailchimpAccount;
    const queries = report.queries(accountWithFakeRole);
    expect(queries).toEqual([]);
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    account.campaigns = [
      {id: '03c138ec97', name: 'AB Test'},
      {id: '1b5d8bd3bd', name: 'Constant Contact API Migration'},
    ];

    const queries = report.queries(account as any);
    expect(queries).toEqual([{campaign_id: '03c138ec97'}, {campaign_id: '1b5d8bd3bd'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async unsubscribesReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'unsubscribesReport');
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
    new MailchimpUnsubscribesReport(),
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

    expect(reportSpyOn).toHaveBeenCalledWith(config.campaign_id, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should have campaign id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const req = await report.report(account, dateRange, config);
    const res = req.data;

    expect(res[0].campaign_id).toBeDefined();
  });
});
