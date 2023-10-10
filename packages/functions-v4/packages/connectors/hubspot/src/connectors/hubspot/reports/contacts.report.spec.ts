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
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotContactsReport(),
    () => setupMockReport(() => data),
    'createdate',
    {type: 'contacts', page: 0}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    const query = queries[0];

    expect(query.account_id).toEqual('123456');
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({results: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      'hs_object_id,createdate,lastmodifieddate,firstname,lastname,email,mobilephone,hubspot_owner_id,lifecyclestage,hs_email_delivered,hs_email_open,hs_email_click,hs_email_bounce,country,state,city,ip_country,ip_city,ip_state,hs_analytics_source,hs_analytics_source_data_1,hs_analytics_source_data_2,hs_lead_status,hs_lifecyclestage_lead_date,hs_lifecyclestage_marketingqualifiedlead_date,hs_lifecyclestage_opportunity_date,hs_lifecyclestage_salesqualifiedlead_date,hs_lifecyclestage_evangelist_date,hs_lifecyclestage_customer_date,hs_lifecyclestage_subscriber_date,hs_lifecyclestage_other_date,hs_analytics_first_url,hubspot_team_id,hubspotscore,company,associatedcompanyid,total_revenue,hs_persona,hs_analytics_num_page_views,num_conversion_events,first_conversion_event_name,first_conversion_date,recent_conversion_event_name,recent_conversion_date,notes_last_contacted,hs_latest_source,annualrevenue,salesforceopportunitystage,phone,contactsame',
      1000
    );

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

    expect(contact).not.toContain('associatedcompanyid');
    expect(contact).not.toContain('hubspot_owner_id');
  });
});
