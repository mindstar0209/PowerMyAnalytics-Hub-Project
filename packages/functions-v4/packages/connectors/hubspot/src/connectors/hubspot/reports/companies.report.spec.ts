import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotCompaniesReport} from './companies.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotCompaniesReport', () => {
  const account = {
    id: '123456',
    scopes: [],
    customproperties: {companies: [{name: 'companieId'}]},
    customObjects: {custom_obj_REViEWS: {id: '123', name: 'Reviews'}},
  } as unknown as HubspotAccount;

  let report: HubspotCompaniesReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotCompaniesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'companies'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/companies.json')));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async companies(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'companies');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotCompaniesReport(),
    () => setupMockReport(() => data),
    'createdate',
    {type: 'companies', page: 0}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([
      {account_id: '123456'},
      {
        account_id: '123456',
        company_hs_object_id: '123',
        filter: 'created',
      },
    ]);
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
      [
        'hs_object_id',
        'createdate',
        'hs_lastmodifieddate',
        'name',
        'hubspot_owner_id',
        'lifecyclestage',
        'country',
        'state',
        'hs_analytics_source',
        'hs_analytics_source_data_1',
        'hs_analytics_source_data_2',
        'hs_lead_status',
        'hubspot_team_id',
        'hubspotscore',
        'total_revenue',
        'companieId',
      ],
      1000
    );

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const company = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(company.date).toEqual('2017-12-07T12:24:23.617Z');
    expect(company.company_hs_object_id).toEqual('624248972');
    expect(company.company_name).toEqual('Biglytics');
    expect(company.custom).toBeDefined();
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const company = res.data[0];

    expect(company).not.toContain('hs_object_id');
    expect(company).not.toContain('name');
  });
});
