import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterConnector} from '../twitter_analytics.connector';
import {TwitterTweetsOrganicReport, TwitterTweetsOrganicReportConfig} from './tweets_organic.report';

describe('TwitterTweetsOrganicReport', () => {
  const account = {id: '123456'} as unknown as TwitterAccount;

  let report: TwitterTweetsOrganicReport;
  let dateRange: DateRange;
  let config: TwitterTweetsOrganicReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new TwitterTweetsOrganicReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'tweets_organic'};
    data = [];
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{accountId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    return;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new TwitterConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new TwitterTweetsOrganicReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
