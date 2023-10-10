import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotListsReport} from './lists.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('HubspotListsReport', () => {
  const account = {id: '123456'} as unknown as HubspotAccount;

  let report: HubspotListsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotListsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'lists'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/lists.json')));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async contactLists(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'contactLists');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotListsReport(),
    () => setupMockReport(() => data),
    undefined,
    {type: 'lists'}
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
    setupMockReport(() => new DataResponse({lists: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({lists: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const list = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(list.date).toEqual(toShortISO(new Date()));
    expect(list.list_id).toEqual(33);
    expect(list.list_name).toEqual('B2B mailing 2018');
    expect(list.list_type).toEqual('STATIC');
    expect(list.lastSizeChangeAt).toEqual(new Date(list.lastSizeChangeAt));
    expect(list.size).toEqual(4);
  });
});
