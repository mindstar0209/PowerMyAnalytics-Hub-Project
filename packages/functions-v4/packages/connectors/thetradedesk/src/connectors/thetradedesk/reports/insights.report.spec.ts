import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {TheTradeDeskAuth} from '../../../auth/thetradedesk.auth';
import fs from 'fs';
import path from 'path';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {TheTradeDeskConnector} from '../thetradedesk.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TheTradeDeskInsightsReport} from './insights.report';
import {TheTradeDeskReportConfig} from './_baseReport';

describe('TheTradeDeskInsightsReport', () => {
  const account = {id: 'partner-id', advertisers: [{id: 'xyz'}, {id: 'abc'}]} as unknown as TheTradeDeskAccount;

  let report: TheTradeDeskInsightsReport;
  let dateRange: DateRange;
  let config: TheTradeDeskReportConfig;
  let data: any;
  let reportSpy: jest.SpyInstance;
  const reportInfo = 'mock';

  beforeEach(() => {
    report = new TheTradeDeskInsightsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'ads', advertiser_id: 'aaa'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'insights.json'))));
  });

  const reportStatus = {Result: [{ReportExecutionState: 'Complete'}]};

  it('should get correct queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([{schedule_advertiser_id: 'xyz'}]);
  });

  it('should get correct report queries', async () => {
    const queries = report.reportQueries(account);

    expect(queries).toEqual([{advertiser_id: 'xyz'}, {advertiser_id: 'abc'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockTheTradeDeskAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockTheTradeDeskAPI() as unknown as TheTradeDeskAPIClient;
    jest.spyOn(TheTradeDeskAuth, 'getClient').mockImplementation(() => api);
    jest.spyOn(TheTradeDeskInsightsReport.prototype, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
    jest.spyOn(TheTradeDeskInsightsReport.prototype, 'asyncReportStatus').mockResolvedValue(reportStatus);
    reportSpy = jest.spyOn(api, 'downloadReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  report = new TheTradeDeskInsightsReport();
  report.asyncPollingWait = 1000; // do not wait long time as with actual online requests

  testConnectorReport(
    account,
    new TheTradeDeskConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    report,
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should report insights report', async () => {
    setupMockReport(() => new DataResponse(data));

    const insights = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(insights.data[0]).toHaveProperty('advertiser_id');
    expect(insights.data[0]).toHaveProperty('CampaignId');
    expect(insights.data[0]).toHaveProperty('CampaignName');
    expect(insights.data[0]).toHaveProperty('AdGroupId');
    expect(insights.data[0]).toHaveProperty('AdGroupName');
    expect(insights.data[0]).toHaveProperty('CreativeName');
    expect(insights.data[0]).toHaveProperty('Ad_Format');
    expect(insights.data[0]).not.toHaveProperty('Ad Format');
    expect(insights.data[0]).not.toHaveProperty('Date');
    expect(insights.data[0]).not.toHaveProperty('Advertiser_ID');
  });
});
