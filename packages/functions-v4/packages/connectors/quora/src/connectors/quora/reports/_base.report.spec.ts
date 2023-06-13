import {BaseQuoraReport, QuoraReportDataConfig} from './_base.report';
import {QuoraAccount} from '../../../quora.account';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';

class MockQuoraBaseReport extends BaseQuoraReport {
  type = 'mock';
  level = 'mock';

  buildFields(config: QuoraReportDataConfig): string[] {
    return [];
  }

  buildParams(config: QuoraReportDataConfig, fields: string[], dateRange: any) {
    return {};
  }

  buildData(res: DataResponse, dateRange: DateRange): DataResponse {
    const fakeData: any[] = [{conversions: {Generic: 0}}];
    return new DataResponse(fakeData);
  }
}

describe('Base Report', () => {
  const account = {
    id: '123456',
    name: '123456',
    accounts: [
      {
        campaigns: [
          {id: '121212', name: 'Test Campaign1'},
          {id: '121213', name: 'Test Campaign2'},
        ],
        currency: 'USD',
        id: '111111',
        name: 'Testy McTesterson',
      },
    ],
  } as unknown as QuoraAccount;
  const dateRange = {start: new Date('2023-05-17'), end: new Date('2023-05-27')};
  let report: BaseQuoraReport;

  beforeEach(() => {
    report = new MockQuoraBaseReport();
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const reportQueries = report.reportQueries(account as any);

    expect(reportQueries).toEqual([{account_id: '111111', attribution_windows: ''}]);
  });

  it('should implement buildFields', function () {
    expect(report.buildFields({} as any)).toEqual([]);
  });

  it('should implement buildParams', function () {
    expect(report.buildParams({} as any, [], dateRange)).toEqual({});
  });

  it('should implement buildData', function () {
    expect(report.buildData({} as any, dateRange)).toBeInstanceOf(DataResponse);
  });
});
