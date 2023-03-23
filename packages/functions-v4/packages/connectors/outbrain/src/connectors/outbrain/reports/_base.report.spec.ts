import {
  BasePerformanceReport,
  buildConversionMetricsByCampaigns,
  outbrainFormulas,
  OutbrainReportDataConfig,
  removeFormulas,
} from './_base.report';
import {OutbrainAccount} from '../../../outbrain.account';
import fs from 'fs';
import path from 'path';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';

class MockOutbrainBaseReport extends BasePerformanceReport {
  type = 'mock';
  params = {};
  endpoint = 'mock';

  buildData(res: DataResponse, startDate?: string) {
    return res;
  }
}

describe('Base Report', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: BasePerformanceReport;
  let data: DataResponse;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;

  beforeEach(() => {
    report = new MockOutbrainBaseReport();
    data = new DataResponse(JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/baseReport.json')))));
    //
    // jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);
    // jest.spyOn(MockOutbrainBaseReport, 'buildData');
  });

  it('empty account should get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  it('should remove formulas from the report', async () => {
    removeFormulas(data);

    outbrainFormulas.map(m => expect(data.data[0]).not.toHaveProperty(m));
  });

  it('should get report', async () => {
    const performance = await report.report(account, dateRange, config);

    expect(performance.data[0]).not.toHaveProperty('conversionMetrics');
    expect(performance.data[0]).toHaveProperty('custom');
  });

  fit('should get an empty report with padding', async () => {
    const data = new DataResponse([
      {
        campaignId: '0035d1e7f0e48625dc656737fefdb2ac82',
        results: [
          {
            metadata: {
              id: '2023-02-01',
              fromDate: '2023-02-01',
              toDate: '2023-02-01',
            },
            metrics: {
              impressions: 0,
              clicks: 0,
              totalConversions: 0,
              conversions: 2,
              viewConversions: 1,
              spend: 0,
              ecpc: 0,
              ctr: 0,
              conversionRate: 0,
              viewConversionRate: 0,
              cpa: 0,
              totalCpa: 0,
              totalSumValue: 0,
              sumValue: 0,
              viewSumValue: 0,
              totalAverageValue: 0,
              averageValue: 0,
              viewAverageValue: 0,
              totalRoas: 0,
              roas: 0,
              conversionMetrics: [
                {
                  name: '30 Seconds',
                  totalConversions: 0,
                  conversions: 1,
                  viewConversions: 1,
                  conversionRate: 0,
                  viewConversionRate: 0,
                  totalCpa: 0,
                  cpa: 0,
                  totalSumValue: 0,
                  sumValue: 0,
                  viewSumValue: 0,
                  totalAverageValue: 0,
                  averageValue: 0,
                  viewAverageValue: 0,
                  totalRoas: 0,
                  roas: 0,
                },
              ],
            },
          },
        ],
        totalResults: 63,
      },
    ]);

    buildConversionMetricsByCampaigns(data);
    const performance = await report.report(account, dateRange, config);

    console.log(1234, performance);
    expect(data.data[0].results).not.toHaveProperty('conversionMetrics');
    expect(data.data[0].results).toHaveProperty('custom');

    //const res = await report.report(account, dateRange, config);

    //
    //expect(performance.data[0].date).toEqual(toShortISO(dateRange.start));
    // expect(performance.data[1].date).toEqual(toShortISO(dateRange.end));
  });
});
