import {AmazonBasePerformanceReport, buildV2Body, buildV3Body} from './_basePerformanceReport';
import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonAdsAccount} from '../../../amazon.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonBody} from '../constants';
import fs from 'fs';
import path from 'path';
import {AmazonAPIClient} from '../../../api/amazon.api';
import {AmazonAuth} from '../../../auth/amazon.auth';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {AmazonAdsReportDataConfig} from './_baseDimensionsReport';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMWSConnector} from '@pma-functions/connectors-amazonmws/src/connectors/amazonmws/amazonmws.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

class MockAmazonBaseReport extends AmazonBasePerformanceReport {
  type = 'mock';
  recordType = 'mock';

  buildBody(
    config: AmazonAdsReportDataConfig,
    dateRange: DateRange,
    metrics: string[],
    profileType?: string
  ): AmazonBody {
    if (config.campaignType === 'sp') {
      const columns = this.fieldsMapper.translate(metrics);

      const groupBy = ['adGroup', 'campaign'];
      const reportTypeId = 'spCampaigns';

      return buildV3Body(columns, reportTypeId, groupBy, dateRange);
    } else {
      const body: any = {};
      if (config.campaignType === 'sb') {
        body['creativeType'] = 'all';
      } else {
        body['tactic'] = config.tactic;
      }
      return buildV2Body(body, metrics, dateRange.end);
    }
  }
}

function buildData(data: DataResponse, dateRange: DateRange) {
  const end = toShortISO(dateRange.end);
  data.forEach(datum => {
    datum.date = end;
  });
}

describe('Base Performance Report', () => {
  const account = {profiles: [{id: '123456', type: 'seller'}], token: 'some_token'} as unknown as AmazonAdsAccount;

  let report: AmazonBasePerformanceReport;
  let data: any[];
  let dateRange: DateRange;
  let config: AmazonAdsReportDataConfig;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new MockAmazonBaseReport();
    dateRange = {start: new Date(new Date().getTime() - 59 * dayTime), end: new Date(new Date().getTime())};
    config = {type: 'performance_ads', campaignType: 'sb', profile_id: '123456'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets/performanceCampaignSb.json'))));
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonAPI {
      async generatePerformanceReports(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonAPI() as unknown as AmazonAPIClient;
    jest.spyOn(AmazonAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'generatePerformanceReports');
    return reportSpy;
  }

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get empty report exceeded date', async () => {
    setupMockReport(() => new DataResponse(data));
    dateRange = {
      start: new Date(new Date().getTime() - 62 * dayTime),
      end: new Date(new Date().getTime() - 61 * dayTime),
    };
    const performance = await report.report(account, dateRange, config);

    expect(performance.data).toEqual([]);
  });

  it('should throw error Account not found', async () => {
    setupMockReport(() => new DataResponse([]));
    config = {type: 'performance_ads', campaignType: 'sb', profile_id: '123'};

    await expect(report.report(account, dateRange, config)).rejects.toThrow('Account not found');
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const performance = await report.report(account, dateRange, config);
    buildData(performance, dateRange);

    expect(performance.data[0]).toHaveProperty('date');
  });

  it('should build sb body', async () => {
    const reportSpyOn = setupMockReport(() => new DataResponse([]));

    await report.report(account, dateRange, config);

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.objectContaining({creativeType: 'all'}),
      expect.stringContaining('sb'),
      expect.stringContaining('mock'),
      expect.stringContaining('123456')
    );
  });

  it('should build sd body', async () => {
    config = {type: 'performance_ads', campaignType: 'sd', profile_id: '123456', tactic: 'T00020'};
    const reportSpyOn = setupMockReport(() => new DataResponse([]));

    await report.report(account, dateRange, config);

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.objectContaining({tactic: 'T00020'}),
      expect.stringContaining('sd'),
      expect.stringContaining('mock'),
      expect.stringContaining('123456')
    );
  });

  it('should build sp body', async () => {
    config = {type: 'performance_ads', campaignType: 'sp', profile_id: '123456'};

    const reportSpyOn = setupMockReport(() => new DataResponse([]));

    await report.report(account, dateRange, config);

    expect(reportSpyOn).toHaveBeenCalledWith(
      expect.objectContaining({
        configuration: expect.objectContaining({
          adProduct: 'SPONSORED_PRODUCTS',
        }),
      }),
      expect.stringContaining('sp'),
      expect.stringContaining('mock'),
      expect.stringContaining('123456')
    );
  });

  it('should return "false" if report status is "IN_PROGRESS"', async () => {
    setupMockStatusReport(() => ({status: 'IN_PROGRESS'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toEqual(false);
  });

  it('should return "false" if report status is "PROCESSING"', async () => {
    setupMockStatusReport(() => ({status: 'PROCESSING'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toEqual(false);
  });

  it('should return "false" if report status is "PENDING"', async () => {
    setupMockStatusReport(() => ({status: 'PENDING'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toEqual(false);
  });

  it('should return "false" if report status is "FAILURE"', async () => {
    setupMockStatusReport(() => ({status: 'FAILURE'}));

    await expect(report.asyncReportStatus(account, dateRange, config, 'some-token')).rejects.toThrow(
      new Error('report status - FAILURE')
    );
  });

  it('should return "false" if report status is "FAILED"', async () => {
    setupMockStatusReport(() => ({status: 'FAILED'}));

    await expect(report.asyncReportStatus(account, dateRange, config, 'some-token')).rejects.toThrow(
      new Error('report status - FAILURE')
    );
  });

  it('should return the report info if its status is "SUCCESS" for API v2', async () => {
    setupMockStatusReport(() => ({status: 'SUCCESS', location: 'WWW'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toBeDefined();
    expect(status.location).toEqual('WWW');
  });

  it('should return the report info if its status is "COMPLETED" for API v3', async () => {
    setupMockStatusReport(() => ({status: 'COMPLETED', url: '123'}));

    const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

    expect(status).toBeDefined();
    expect(status.url).toEqual('123');
  });
});

export function testAmazonBaseReport(account: AmazonAdsAccount, report: any, data: any) {
  const reportStatus = {status: 'SUCCESS'};

  jest.spyOn(report, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
  jest.spyOn(report, 'asyncReportStatus').mockResolvedValue(reportStatus);
  jest.spyOn(report, 'asyncReportData').mockResolvedValue(new DataResponse(data));

  const testEnvironment = setupFirebaseTestEnvironment();
  // Setup mock report
  testConnectorReport(
    account,
    new AmazonMWSConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    report,
    () => setupMockStatusReport(() => new DataResponse(data))
  );
}

export function setupMockStatusReport(func: CallableFunction) {
  class MockAmazonAPI {
    async getReportStatus(...args: any[]) {
      return func(...args);
    }
    async downloadReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockAmazonAPI() as unknown as AmazonAPIClient;
  jest.spyOn(AmazonAuth, 'getClient').mockImplementation(() => api);
  jest.spyOn(api, 'getReportStatus');
}
