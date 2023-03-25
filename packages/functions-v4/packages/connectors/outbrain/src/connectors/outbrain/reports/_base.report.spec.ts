import {BasePerformanceReport, outbrainFormulas, OutbrainReportDataConfig} from './_base.report';
import {OutbrainAccount} from '../../../outbrain.account';
import fs from 'fs';
import path from 'path';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainAPIClient} from '../../../api/outbrain.api';
import {OutbrainAuth} from '../../../auth/outbrain.auth';

class MockOutbrainBaseReport extends BasePerformanceReport {
  type = 'mock';

  endpoint = 'mock';

  buildData(data: DataResponse, startDate: string): DataResponse {
    return data
      .map((campaign: any) => {
        return campaign.results.map((datum: any) => {
          return {
            date: datum.metadata.id,
            campaign_id: campaign.campaignId,
            ...datum.metrics,
          };
        });
      })
      .flatten();
  }
}

describe('Base Report', () => {
  const account = {id: '123456', marketers: [{id: '98765'}]} as unknown as OutbrainAccount;

  let report: BasePerformanceReport;
  let data: DataResponse;
  let dateRange: DateRange;
  let config: OutbrainReportDataConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockOutbrainBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-05-27')};
    config = {type: 'performance', marketer_id: '98765', conversion_type: ''};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceReport.json'))));
  });

  function setupMockReport(func: CallableFunction) {
    class MockOutbrainAPI {
      async performance(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockOutbrainAPI() as unknown as OutbrainAPIClient;
    jest.spyOn(OutbrainAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'performance');
    return reportSpy;
  }

  it('should always get empty queries', async () => {
    const request = report.queries({} as any);

    expect(request).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.reportQueries(account as any);

    expect(queries).toEqual([{marketer_id: '98765', conversion_type: ''}]);
  });

  it('should get an empty report with padding', async () => {
    setupMockReport(() => new DataResponse([]));
    const performance = await report.report(account, dateRange, config);
    expect(performance.data[0].date).toEqual('2021-04-27');
    expect(performance.data[1].date).toEqual('2022-05-27');
  });

  it('should get report', async () => {
    setupMockReport(() => new DataResponse(data));
    const base = await report.report(account, dateRange, config);

    expect(outbrainFormulas.every((datum: any) => !(datum in base.data[0]))).toBeTruthy();
    expect(base.data[0]).not.toHaveProperty('conversionMetrics');
    expect(base.data[0]).toHaveProperty('custom');
  });
});
