import {AmazonMWSReportConfig, BaseReports} from './_baseReports';
import {AsyncDataResponse, DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import fs from 'fs';
import path from 'path';
import {fixKeysName} from '@pma/shared/utils/fix-keys-name/fix-keys-name';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMWSConnector} from '../amazonmws.connector';

class MockAmazonMWSBaseReport extends BaseReports {
  type = 'mock';
  reportType = 'mock';

  buildData(res: DataResponse, config: AmazonMWSReportConfig, account: AmazonMWSAccount): DataResponse | Promise<any> {
    return res.map((datum: any) => {
      const fixed = fixKeysName(datum);
      fixed.date = fixed.approval_date;

      return fixed;
    });
  }
}

describe('Base Report', () => {
  const account = {id: '123'} as unknown as AmazonMWSAccount;

  let report: BaseReports;
  let dateRange: DateRange;
  let config: AmazonMWSReportConfig;
  let reportSpy: jest.SpyInstance;
  let data: any[];

  beforeEach(() => {
    report = new MockAmazonMWSBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
  });

  it('should get the correct report queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async spReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'spReport');
    return reportSpy;
  }

  it('should create async report', async () => {
    setupMockReport(() => new AsyncDataResponse('some-token'));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new AsyncDataResponse('some-token'));
  });

  describe('asyncReportStatus', () => {
    function setupMockReport(func: CallableFunction) {
      class MockAmazonMWSAPI {
        async getReportStatus(...args: any[]) {
          return func(...args);
        }
      }

      const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
      jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'getReportStatus');
      return reportSpy;
    }

    it('should return "false" where there is known retry error', async () => {
      setupMockReport(() => {
        throw new Error('You exceeded your quota');
      });

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      expect(status).toEqual(false);
    });

    it('should throw error where there is unknown error', async () => {
      setupMockReport(() => {
        throw new Error('mock-error');
      });

      await expect(report.asyncReportStatus(account, dateRange, config, 'some-token')).rejects.toThrow(
        new Error('mock-error')
      );
    });

    it('should return "false" if info request failed due to too many requests', async () => {
      const reportStatus = new DataResponse({processingStatus: 'FATAL'});
      setupMockReport(() => reportStatus);

      const status = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(status).rejects.toThrow(new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'));
    });

    it('should return the report info if its status is "CANCELLED"', async () => {
      const reportStatus = new DataResponse({processingStatus: 'CANCELLED'});
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(reportStatus.data);
    });

    it('should return the report info if its status is "DONE', async () => {
      const reportStatus = new DataResponse({processingStatus: 'DONE'});
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      expect(status).toEqual(reportStatus.data);
    });

    it('should return false when async does not finish', async () => {
      const reportStatus = new DataResponse({processingStatus: 'IN_PROGRESS'});
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      expect(status).toEqual(false);
    });
  });

  describe('asyncReportData', () => {
    const reportInfo = 'mock';
    it('should get empty report', async () => {
      setupMockAsyncReportDownload(() => new DataResponse([]));
      const reportStatus = new DataResponse({processingStatus: 'CANCELLED'});

      const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

      expect(res).toEqual(new DataResponse([]));
    });

    it('should get empty report', async () => {
      const reportStatus = new DataResponse({processingStatus: 'DONE', reportDocumentId: 'abc'});
      setupMockAsyncReportDownload(() => new DataResponse(data));

      const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

      expect(res).toBeInstanceOf(DataResponse);
    });
  });
});

export function testAmazonMWSBaseReport(account: AmazonMWSAccount, report: any, data: any, config: any) {
  const reportStatus = new DataResponse({processingStatus: 'DONE', reportDocumentId: 'abc'});

  jest.spyOn(report, 'report').mockResolvedValue(new AsyncDataResponse({}));
  jest.spyOn(report, 'asyncReportStatus').mockResolvedValue(reportStatus);

  const testEnvironment = setupFirebaseTestEnvironment();
  // Setup mock report
  testConnectorReport(
    account,
    new AmazonMWSConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    report,
    () => setupMockAsyncReportDownload(() => new DataResponse(data)),
    undefined,
    config
  );
}

export function setupMockAsyncReportDownload(func: CallableFunction) {
  class MockAmazonMWSAPI {
    async downloadReport(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
  jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
  const reportSpy: jest.SpyInstance = jest.spyOn(api, 'downloadReport');
  return reportSpy;
}
