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
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {FirebaseDatabase} from '@firebase/database-types';
import fetch from 'node-fetch';
import {Bucket, Storage} from '@google-cloud/storage';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import {SystemLogEntry, SystemLogsService} from '@pma-functions/core/src/services/system-logs/system-logs.service';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMWSReportConfig, BaseReports} from './_amazonMWSBaseReports';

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

  beforeAll(async () => {
    report = new MockAmazonMWSBaseReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'returns_FBA'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/returnsFbaReport.json'))));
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

  it('should get the correct report queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account_id: '123'}]);
  });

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
      const reportStatus = {processingStatus: 'FATAL'};
      setupMockReport(() => reportStatus);

      const status = report.asyncReportStatus(account, dateRange, config, 'some-token');

      await expect(status).rejects.toThrow(new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'));
    });

    it('should return the report info if its status is "CANCELLED"', async () => {
      const reportStatus = {processingStatus: 'CANCELLED'};
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');
      expect(status).toEqual(reportStatus);
    });

    it('should return the report info if its status is "DONE', async () => {
      const reportStatus = {processingStatus: 'DONE'};
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      expect(status).toEqual(reportStatus);
    });

    it('should return false when async does not finish', async () => {
      const reportStatus = {processingStatus: 'IN_PROGRESS'};
      setupMockReport(() => reportStatus);

      const status = await report.asyncReportStatus(account, dateRange, config, 'some-token');

      expect(status).toEqual(false);
    });
  });

  describe('asyncReportData', () => {
    const reportInfo = 'mock';
    it('should get empty report', async () => {
      setupMockReportDownload(() => new DataResponse([]));
      const reportStatus = {processingStatus: 'CANCELLED'};

      const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

      expect(res).toEqual(new DataResponse([]));
    });

    it('should get report', async () => {
      const reportStatus = {processingStatus: 'DONE', reportDocumentId: 'abc'};
      setupMockReportDownload(() => new DataResponse(data));

      const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

      expect(res).toBeInstanceOf(DataResponse);
    });
  });
});

const firestoreRules = `
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}`;

const storageRules = `
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;
    }
  }
}`;

export async function testAmazonMWSBaseReport(account: AmazonMWSAccount, report: any, data: any, config?: any) {
  report.asyncPollingWait = 1000; // do not wait long time as with actual online requests
  const reportStatus = {processingStatus: 'DONE'};
  let testEnvironment = setupFirebaseTestEnvironment();
  const connector = new AmazonMWSConnector(
    testEnvironment.database,
    testEnvironment.firestore,
    testEnvironment.auth,
    testEnvironment.storage
  );
  jest.spyOn(report, 'report').mockResolvedValue(new AsyncDataResponse('some-token'));
  jest.spyOn(report, 'asyncReportStatus').mockResolvedValue(reportStatus);

  describe('extended tests', () => {
    beforeAll(async () => {
      const testEnvironmentContext: any = {};
      testEnvironmentContext.env = await initializeTestEnvironment({
        projectId: 'test',
        firestore: {host: '127.0.0.1', port: 5010, rules: firestoreRules},
        database: {host: '127.0.0.1', port: 5011},
        storage: {host: '127.0.0.1', port: 5012, rules: storageRules},
      });
      const context = testEnvironmentContext.env.unauthenticatedContext();
      testEnvironmentContext.auth = null as any;
      testEnvironmentContext.database = context.database() as FirebaseDatabase;
      testEnvironmentContext.firestore = context.firestore();
      const storage = context.storage(); // Need to mock firebase storage object
      testEnvironmentContext.bucket = {
        file: (p: string) => {
          const ref = storage.ref(p);
          let isExists = false;
          return {
            exists: () => {
              return [isExists];
            },
            save: (data: any) => {
              isExists = true;
              if (typeof data === 'string') {
                return ref.putString(data);
              }
              return ref.put(data);
            },
            publicUrl: () => ref.getDownloadURL(),
            download: async () => {
              const url = await ref.getDownloadURL();
              const req = await fetch(url);
              const buffer = await req.buffer();
              return [buffer];
            },
            delete: () => ref.delete(),
          };
        },
      } as any as Bucket;

      testEnvironmentContext.storage = {
        bucket: () => testEnvironmentContext.bucket,
      } as any as Storage;

      servicesInitFirebase(testEnvironmentContext.firestore);

      // Disable logs during testing
      const logEntry = {insert: () => null, update: () => null} as unknown as SystemLogEntry;
      jest.spyOn(SystemLogsService, 'log').mockReturnValue(Promise.resolve(logEntry));
      if (report.type === 'sales_and_traffic_by_asin') {
        report.setStorage(testEnvironmentContext.storage);
      }
      testEnvironment = testEnvironmentContext;
    });
    // Setup mock report
    testConnectorReport(
      account,
      connector,
      report,
      () => setupMockReportDownload(() => new DataResponse(data)),
      undefined,
      config
    );
  });
}

export function setupMockReportDownload(func: CallableFunction) {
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
