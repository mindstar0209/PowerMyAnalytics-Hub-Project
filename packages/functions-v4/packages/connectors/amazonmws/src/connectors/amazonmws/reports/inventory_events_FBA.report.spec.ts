import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {
  AmazonMwsInventoryEventsFBAReport,
  AmazonMwsInventoryEventsFBAReportConfig,
} from './inventory_events_FBA.report';

describe('AmazonMwsInventoryEventsFBAReport', () => {
  const account = {id: '123'} as unknown as AmazonMwsAccount;

  let report: AmazonMwsInventoryEventsFBAReport;
  let dateRange: DateRange;
  let config: AmazonMwsInventoryEventsFBAReportConfig;

  beforeEach(() => {
    report = new AmazonMwsInventoryEventsFBAReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'inventory_events_FBA'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct report queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  it('should get an empty report', async () => {
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });
});
