import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleConnector} from '../shareasale.connector';
import {ShareASaleProgressLifetimeReport, ShareASaleProgressLifetimeReportConfig} from './progress_lifetime.report';
import {setupMockReport} from './progress.report.spec';

describe('ShareASaleProgressLifetimeReport', () => {
  const account = {id: '123456'} as unknown as ShareASaleAccount;

  let report: ShareASaleProgressLifetimeReport;
  let dateRange: DateRange;
  let config: ShareASaleProgressLifetimeReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new ShareASaleProgressLifetimeReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'progress_lifetime'};
    data = [
      {
        RepDate: '04/27/2022',
        NetSales: '$1,013.20',
        Commissions: '$202.64',
        Affiliates: '112',
        ActiveAffiliates: '21',
      },
    ];
  });

  it('should always get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new ShareASaleConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new ShareASaleProgressLifetimeReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get progress lifetime report', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].Affiliates_Lifetime).toBeDefined();
    expect(res.data[0].ActiveAffiliates_Lifetime).toBeDefined();

    expect(res.data[0].Affiliates_).not.toBeDefined();
    expect(res.data[0].ActiveAffiliates_).not.toBeDefined();
  });
});
