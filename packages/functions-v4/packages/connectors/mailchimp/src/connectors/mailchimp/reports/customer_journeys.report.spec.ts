import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {MailchimpAPIClient} from '../../../api/mailchimp.api';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {MailchimpAccount} from '../../../mailchimp.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {MailchimpConnector} from '../mailchimp.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import {MailchimpCustomerJourneysReport, MailchimpCustomerJourneysReportConfig} from './customer_journeys.report';
import path from 'path';

describe('Mailchimp Customer journeys report', () => {
  const account = {id: '33369841'} as unknown as MailchimpAccount;

  let report: MailchimpCustomerJourneysReport;
  let dateRange: DateRange;
  let config: MailchimpCustomerJourneysReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new MailchimpCustomerJourneysReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'customer_journeys', customer_journey_id: '2175ff6dff'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/customer_journeys.json')).steps;
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);
    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    account.customerJourneys = [
      {id: '2175ff6dff', name: 'Data Studio Education Series'},
      {id: '598ec71cba', name: 'New Trial'},
    ];

    const queries = report.queries(account as any);
    expect(queries).toEqual([{customer_journey_id: '2175ff6dff'}, {customer_journey_id: '598ec71cba'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMailchimpAPI {
      async customerJourneysReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMailchimpAPI() as unknown as MailchimpAPIClient;
    jest.spyOn(MailchimpAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'customerJourneysReport');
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
    new MailchimpCustomerJourneysReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'customer_journey', customer_journey_id: 'abc'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const journeys = await report.report(account, dateRange, config);

    expect(journeys).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(config.customer_journey_id, 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should have email id field', async () => {
    setupMockReport(() => new DataResponse(data));

    const journeys = await report.report(account, dateRange, config);
    const journey = journeys.data[0];

    expect(journey.email_id).toBeDefined();
    expect(journey).not.toHaveProperty('id');
  });

  it('should rename automation emails sent field', async () => {
    setupMockReport(() => new DataResponse(data));

    const journeys = await report.report(account, dateRange, config);
    const journey = journeys.data[0];

    expect(journey.automation_emails_sent).toBeDefined();
    expect(journey.emails_sent).not.toBeDefined();
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const journeys = await report.report(account, dateRange, config);
    const journey = journeys.data[0];

    expect(journey).not.toHaveProperty('id');
    expect(journey).not.toHaveProperty('type');
  });
});
