import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector, HubSpotReportDataConfig} from '../hubspot.connector';
import {HubspotEmailsStatsReport} from './emails_stats.report';
import {extractDataFromFile} from './utils';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubspotAuth} from '../../../auth/hubspot.auth';

describe('HubspotEmailsStatsReport', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  const account = {id: '123456', scopes: []} as unknown as HubspotAccount;
  let report: HubspotEmailsStatsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotEmailsStatsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'emails_stats'};
    data = extractDataFromFile('test-assets/emails_stats_Report.json');
  });

  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotEmailsStatsReport(),
    () => setupMockReport(() => extractDataFromFile('test-assets/emails_stats_Report.json')),
    'undefined',
    {type: 'emails_stats', page: 0}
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
      async getEmailStatistics(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubspotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getEmailStatistics');

    return reportSpy;
  }

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({objects: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({objects: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    //TODO GET REAL DATA
    expect(res).toBeDefined();
  });
});
