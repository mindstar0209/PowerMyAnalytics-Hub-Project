import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBalanceReport} from './balance.report';
import {TikTokReportDataConfig} from './_baseDimensionsReport';

describe('TikTokBalanceReport', () => {
  const account = {
    id: '123456',
    advertisers: [
      {id: '123', balance: 1117.47},
      {id: '456', balance: 770.15},
    ],
  } as unknown as TikTokAccount;

  let report: TikTokBalanceReport;
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;

  beforeEach(() => {
    report = new TikTokBalanceReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'balance', account_id: '123'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}, {account_id: '456'}]);
  });

  it('should get a balance', async () => {
    const balance = await report.report(account, dateRange, config);
    expect(balance.data[0].balance).toEqual(1117.47);
  });

  it('should get an empty report when missing the subaccount', async () => {
    config.account_id = 'fake-account';

    await expect(report.report(account, dateRange, config)).rejects.toThrow('Ad account not found');
  });
});
