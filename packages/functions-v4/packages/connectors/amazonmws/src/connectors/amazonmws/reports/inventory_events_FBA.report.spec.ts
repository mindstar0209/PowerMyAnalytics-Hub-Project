import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {
  AmazonMWSInventoryEventsFBAReport,
  AmazonMWSInventoryEventsFBAReportConfig,
} from './inventory_events_FBA.report';

describe('AmazonMWSInventoryEventsFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: AmazonMWSInventoryEventsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMWSInventoryEventsFBAReportConfig;

  beforeEach(() => {
    report = new AmazonMWSInventoryEventsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory_events_FBA'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  it('should get empty queries when account is not FBA account', async () => {
    account.isFBA = 'false';
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  it('should get an empty report', async () => {
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
