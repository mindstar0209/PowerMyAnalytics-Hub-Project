import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import {TheTradeDeskReportConfig} from './_baseReport';
import {TheTradeDeskAudiencesReport} from './audience.report';
import fs from 'fs';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {TheTradeDeskConnector} from '../thetradedesk.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('TheTradeDeskAudiencesReport', () => {
  const account = {id: 'partner-id', advertisers: [{id: 'xyz'}, {id: 'abc'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskAudiencesReport;
  let dateRange: DateRange;
  let config: TheTradeDeskReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new TheTradeDeskAudiencesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', advertiser_id: 'xyz'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'audience.json'))));
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account);

    expect(queries).toEqual([{advertiser_id: 'xyz'}, {advertiser_id: 'abc'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTheTradeDeskAPI {
      async baseReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
    jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'baseReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TheTradeDeskConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TheTradeDeskAudiencesReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {advertiser_id: 'abc'}
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0].AudienceDescription).toEqual(null);
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];
    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: {PageStartIndex: 1000}});

    expect(reportSpyOn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({PageStartIndex: 1000}));
    expect(res).toEqual(new DataResponse([], extras));
  });
});
