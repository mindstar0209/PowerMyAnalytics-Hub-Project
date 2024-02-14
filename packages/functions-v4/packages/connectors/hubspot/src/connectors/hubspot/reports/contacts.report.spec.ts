import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotContactsReport} from './contacts.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotContactsReport', () => {
  const account = {
    id: '123456',
    scopes: [],
    dealOwners: {1234: 'mock_deal_owner'},
    customproperties: {contacts: [{name: 'contactsame'}]},
    contactPersona: {12345: 'mock_contact_persona'},
  } as unknown as HubspotAccount;

  let report: HubspotContactsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotContactsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'contacts'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/contacts.json')));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async contacts(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'contacts');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new HubspotContactsReport(),
    () => setupMockReport(() => data),
    'createdate',
    {type: 'contacts', page: 0}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({results: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(expect.any(String), 1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const contact = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(contact.date).toEqual('2017-12-07T12:27:00.312Z');
    expect(contact.custom).toBeDefined();
    expect(contact.hubspot_owner_id).toEqual('1234');
    expect(contact.hubspot_owner).toEqual('mock_deal_owner');
    expect(contact.hs_persona).toEqual('mock_contact_persona');
  });

  it('total revenue should be a number', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const contact = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(typeof contact.total_revenue).toBe('number');
  });

  it('lifecycle stage should replaced with label', async () => {
    setupMockReport(() => data);
    account.contactStages = {47026204: 'Audience'};

    const res = await report.report(account, dateRange, config);
    const contact = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(contact.lifecyclestage).toEqual('Audience');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);
    account.customproperties = {
      contacts: [
        {
          description: "The company's actual or estimated annual revenue",
          label: 'Annual Revenue',
          name: 'annualrevenue',
          type: 'string',
        },
      ],
    } as any as Dictionary;

    const res = await report.report(account, dateRange, config);
    const contact = res.data[0];

    expect(contact).not.toHaveProperty('annualrevenue');
  });
});
