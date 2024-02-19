import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {MicrosoftAccount} from '../../../microsoft.account';
import {BingConnector} from '../bing.connector';
import {BingCompetitionReport, BingCompetitionReportConfig} from './competition.report';
import * as fs from 'fs';
import * as path from 'path';
import {MicrosoftAPIClient} from '../../../api/microsoft.api';
import {MicrosoftAuth} from '../../../auth/microsoft.auth';

describe('BingCompetitionReport', () => {
  const account = {id: '123456', activeAccounts: [{Id: '567'}]} as unknown as MicrosoftAccount;

  let report: BingCompetitionReport;
  let dateRange: DateRange;
  let config: BingCompetitionReportConfig;

  let summaryData: any;
  let segmentedData: any;

  beforeEach(() => {
    report = new BingCompetitionReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'competition', account: '12345'};

    summaryData = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/competition.summary.json'))));
    segmentedData = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/competition.segmented.json'))));
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);
    expect(queries).toEqual([{account: '567'}]);
  });

  it('should get no report queries for account without activeAccounts', async () => {
    const queries = report.reportQueries({} as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockMicrosoftAPI {
      async getAuctionInsightData(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockMicrosoftAPI() as unknown as MicrosoftAPIClient;
    jest.spyOn(MicrosoftAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'getAuctionInsightData');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new BingConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new BingCompetitionReport(),
    () => setupMockReport(() => new DataResponse(summaryData))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => ({Entries: null, Segments: null, UsedImpressions: 0, UsedKeywords: 0}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get segmented report', async () => {
    setupMockReport(() => segmentedData);

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toEqual(50);
    expect(res.data[0]).toEqual({
      AboveRate: 0.5697,
      ImpressionShare: 0.3233,
      OutrankingShare: 0.0659,
      OverlapRate: 0.3572,
      Segments: undefined,
      TimePeriod: '2022-01-01',
      TopOfPageRate: 0.6888,
      competitionAveragePosition: 0,
      domain: 'amazon.com',
    });

    for (const row of res.data) {
      expect(row.AveragePosition).not.toBeDefined();
      expect(row.competitionAveragePosition).toBeDefined();
    }
  });

  it('should get summary report', async () => {
    setupMockReport(() => summaryData);

    const res = await report.report(account, dateRange, config);

    expect(res.data.length).toEqual(25);
    expect(res.data[0]).toEqual({
      AboveRate: 0.4915,
      ImpressionShare: 0.2996,
      OutrankingShare: 0.1181,
      OverlapRate: 0.3592,
      TopOfPageRate: 0.5488,
      competitionAveragePosition: 0,
      domain: 'amazon.com',
    });

    for (const row of res.data) {
      expect(row.AveragePosition).not.toBeDefined();
      expect(row.competitionAveragePosition).toBeDefined();
    }
  });
});
