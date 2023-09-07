import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector, HubSpotReportDataConfig} from '../hubspot.connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {extractDataFromFile} from './utils';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubspotAuth} from '../../../auth/hubspot.auth';
import {HubspotBaseUtmContentReport} from './_utm.report';

class MockHubspotBaseUtmContentReport extends HubspotBaseUtmContentReport {
  type = 'utm_campaign';
  utmType = 'campaign';
}

describe('HubspotBaseUtmContentReport', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  const account = {id: '123456', scopes: []} as unknown as HubspotAccount;
  let report: HubspotBaseUtmContentReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockHubspotBaseUtmContentReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'utm_campaign'};
    data = extractDataFromFile('test-assets/utm_Report.json');
  });

  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new MockHubspotBaseUtmContentReport(),
    () => setupMockReport(() => extractDataFromFile('test-assets/utm_Report.json')),
    'createdate',
    {type: 'utm_campaign', page: 0}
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

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getUtmReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubspotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getUtmReport');

    return reportSpy;
  }

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({breakdowns: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    //TODO GET REAL DATA
    expect(res).toBeDefined();
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    const companies = res.data[0];

    expect(companies).not.toContain('hs_object_id');
    expect(companies).not.toContain('name');
  });
});
