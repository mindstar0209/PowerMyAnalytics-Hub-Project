import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotTicketsReport} from './tickets.report';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

describe('HubspotTicketsReport', () => {
  const account = {
    id: '123456',
    scopes: ['tickets'],
    customproperties: {tickets: [{name: 'ticketId'}]},
  } as unknown as HubspotAccount;

  let report: HubspotTicketsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotTicketsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'tickets'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/tickets.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async searchByType(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'searchByType');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotTicketsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'createdate',
    {type: 'tickets'}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'created'},
      {account_id: '123456', filter: 'modified'},
    ]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123456', filter: 'created'},
      {account_id: '123456', filter: 'modified'},
    ]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an empty report without scopes', async () => {
    const res = await report.report({...account, scopes: ['pages']}, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({results: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      'tickets',
      {
        page: 1000,
        type: 'tickets',
      },
      dateRange,
      [
        'hs_object_id',
        'createdate',
        'hs_createdate',
        'hs_lastmodifieddate',
        'closed_date',
        'hubspot_owner_id',
        'source_type',
        'hubspot_team_id',
        'hs_pipeline',
        'hs_pipeline_stage',
        'hs_ticket_category',
        'hs_ticket_priority',
        'hs_num_times_contacted',
        'hubspot_owner_assigneddate',
        'time_to_close',
        'time_to_first_agent_reply',
        'num_contacted_notes',
        'content',
        'subject',
        'hs_resolution',
        'hs_feedback_last_ces_rating',
        'hs_feedback_last_ces_follow_up',
        'hs_lastcontacted',
        'ticketId',
      ]
    );

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data));
    account.dealOwners = {5260509: 'Patrick Riemers'};
    account.ticketStages = {
      '0': {
        label: 'Support pipeline',
        stages: {'1': 'New', '2': 'Waiting on contact', '3': 'Waiting on us', '4': 'Closed'},
      },
    };
    account.customproperties = {
      tickets: [
        {
          description: 'Subject of ticket',
          label: '',
          name: 'subject',
          type: 'string',
        },
      ],
    };

    const res = await report.report(account, dateRange, config);
    const ticket = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ticket.createdate).toEqual('2019-01-18T13:54:45.106Z');
    expect(ticket.date).toEqual('2019-01-18T13:54:45.106Z');
    expect(ticket.ticket_hs_object_id).toEqual('5549256');
    expect(ticket.hs_closed_amount_in_home_currency).toEqual(43);
    expect(ticket.amount_in_home_currency).toEqual(43);
    expect(ticket.hubspot_owner).toEqual('Patrick Riemers');
    expect(ticket.hs_pipeline).toEqual('Support pipeline');
    expect(ticket.custom).toEqual('{"subject":"test"}');
  });

  it('should contain fallback for createdate', async () => {
    setupMockReport(
      () =>
        new DataResponse({
          results: data.results.map((row: any) => ({
            ...row,
            properties: {
              ...row.properties,
              createdate: '',
              hs_createdate: '2019-01-18T13:54:45.106Z',
            },
          })),
        })
    );

    const res = await report.report(account, dateRange, config);
    const ticket = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ticket.createdate).toEqual('2019-01-18T13:54:45.106Z');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const page = res.data[0];

    expect(page).not.toContain('hs_createdate');
    expect(page).not.toContain('hs_object_id');
  });
});
