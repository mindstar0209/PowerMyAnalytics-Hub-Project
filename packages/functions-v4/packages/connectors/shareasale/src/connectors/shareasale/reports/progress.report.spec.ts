import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleProgressReport, ShareASaleProgressReportConfig} from './progress.report';
import {ShareASaleAPIClient} from '../../../api/shareasale.api';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';

export function setupMockReport(func: CallableFunction) {
  class MockShareASaleAPI {
    async progressReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockShareASaleAPI() as unknown as ShareASaleAPIClient;
  jest.spyOn(ShareASaleAuth, 'getClient').mockImplementation(() => api);
  return jest.spyOn(api, 'progressReport');
}

describe('ShareASaleProgressReport', () => {
  const account = {id: '123456'} as unknown as ShareASaleAccount;

  let report: ShareASaleProgressReport;
  let dateRange: DateRange;
  let config: ShareASaleProgressReportConfig;
  let data: any[];

  beforeEach(() => {
    report = new ShareASaleProgressReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'progress'};
    data = [
      {
        RepDate: '04/27/2022',
        Clicks: '35',
        GrossSales: '$1,013.20',
        Voids: '0',
        NetSales: '$1,013.20',
        NumberofSales: '16',
        ManualCredits: '0',
        Commissions: '$202.64',
        Affiliates: '112',
        ActiveAffiliates: '21',
        NumbSales: '12',
        NumbLeads: '4',
        NumbTwoTier: '0',
        NumbBonuses: '0',
        NumbPayPerCall: '0',
        NumbLeapFrog: '0',
        SaleCommissions: '$202.64',
        LeadCommissions: '$0.00',
        TwoTierCommissions: '$0.00',
        BonusCommissions: '$0.00',
        PayPerCallCommissions: '$0.00',
        LeapFrogCommissions: '$0.00',
      },
    ];
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123456'}]);
  });

  it('should always get empty report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse({progress_daily: [], progress_lifetime: []}));
  });

  it('should have progress daily and progress lifetime entries', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data.progress_daily).toBeDefined();
    expect(res.data.progress_lifetime).toBeDefined();
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    const daily = res.data.progress_daily;

    expect(daily.length).toBeGreaterThan(0);
    expect(daily[0].date).toEqual('2022-04-27');
    expect(daily[0].RepDate).not.toBeDefined();
    expect(daily[0].GrossSales).toEqual('1013.20');
    expect(daily[0].ga_cost).toBeDefined();
  });

  it('should build data with multiple invalid characters appearance', async () => {
    setupMockReport(() => new DataResponse([{RepDate: '04/27/2022', GrossSales: '$1,013,000.20'}]));

    const res = await report.report(account, dateRange, config);

    const daily = res.data.progress_daily;

    expect(daily[0].GrossSales).toEqual('1013000.20');
  });
});
