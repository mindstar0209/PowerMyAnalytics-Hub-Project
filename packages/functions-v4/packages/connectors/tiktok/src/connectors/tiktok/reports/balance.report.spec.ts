import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {TikTokAccount} from '../../../tiktok.account';
import {TikTokBalanceReport} from './balance.report';
import {TikTokReportDataConfig} from '../constants';
import {toShortISO} from '@pma/shared/utils/date/date';

describe('TikTokBalanceReport', () => {
  const account = {id: '123456', advertisers: [{id: '123', balance: 1117.47}, {id: '456'}]} as unknown as TikTokAccount;

  let report: TikTokBalanceReport;
  let dateRange: DateRange;
  let config: TikTokReportDataConfig;

  beforeEach(() => {
    report = new TikTokBalanceReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'balance', account_id: '123', page: 1};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}, {account_id: '456'}]);
  });

  it('should get an empty report', async () => {
    const account = {id: '123', advertisers: [{id: '456'}, {id: '789'}]} as unknown as TikTokAccount;

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an balance', async () => {
    const balance = await report.report(account, dateRange, config);
    expect(balance.data).toEqual([{balance: 1117.47, date: toShortISO(new Date())}]);
  });
});
