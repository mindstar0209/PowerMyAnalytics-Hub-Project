import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {AmazonMWSAccount} from '../../../amazonmws.account';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {AmazonMWSSalesAndTrafficByAsin} from './sales_and_traffic_by_asin.report';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import fs from 'fs';
import path from 'path';
import {AmazonMWSAPIClient} from '../../../api/amazonmws.api';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {FirebaseDatabase} from '@firebase/database-types';
import fetch from 'node-fetch';
import {Bucket, Storage} from '@google-cloud/storage';
import {servicesInitFirebase} from '@pma-functions/core/src/services';
import {SystemLogEntry, SystemLogsService} from '@pma-functions/core/src/services/system-logs/system-logs.service';

describe('AmazonMWSSalesAndTrafficByAsin', () => {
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

  let testEnvironment = setupFirebaseTestEnvironment();
  const account = {
    id: '123',
    marketplace: 'ATVPDKIKX0DER',
    marketplaces: ['A1AM78C64UM0Y8', 'A2EUQ1WTGCTBG2', 'ATVPDKIKX0DER'],
  } as unknown as AmazonMWSAccount;

  let dateRange: DateRange;
  let config: AmazonMWSByMarketplaceReportConfig;
  let data: any[];
  const reportInfo = 'mock';
  let report: AmazonMWSSalesAndTrafficByAsin;

  function setupMockReport(func: CallableFunction) {
    class MockAmazonMWSAPI {
      async downloadReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockAmazonMWSAPI() as unknown as AmazonMWSAPIClient;
    jest.spyOn(AmazonMWSAuth, 'getClient').mockImplementation(() => api);
    jest.spyOn(api, 'downloadReport');
  }

  beforeEach(async () => {
    report = new AmazonMWSSalesAndTrafficByAsin();
    report.setStorage(testEnvironment.storage);
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
    config = {type: 'mock', marketplace_id: 'A1AM78C64UM0Y8'};
  });

  it('should get empty queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);
    expect(queries).toEqual([
      {account_id: '123', marketplace_id: 'A1AM78C64UM0Y8'},
      {account_id: '123', marketplace_id: 'A2EUQ1WTGCTBG2'},
      {account_id: '123', marketplace_id: 'ATVPDKIKX0DER'},
    ]);
  });

  describe('AmazonMWSSalesAndTrafficByAsin', () => {
    beforeAll(async () => {
      console.log(11111);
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

      report.setStorage(testEnvironmentContext.storage);
      testEnvironment = testEnvironmentContext;
      testConnectorReport(
        account,
        new AmazonMWSConnector(
          testEnvironment.database,
          testEnvironment.firestore,
          testEnvironment.auth,
          testEnvironment.storage
        ),
        new AmazonMWSSalesAndTrafficByAsin().setStorage(testEnvironment.storage),
        () => setupMockReport(() => new DataResponse(data))
      );
    });
  });
  // describe('async', () => {
  //   data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets/sales_and_traffic_report.json'))));
  //   testAmazonMWSBaseReport(account, new AmazonMWSSalesAndTrafficByAsin(), data);
  // });

  it('should get empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));

    const reportStatus = {processingStatus: 'DONE'};

    const res = await report.asyncReportData(account, dateRange, config, reportInfo, reportStatus);

    expect(res.data[0]).toHaveProperty('parent_asin');
    expect(res.data[0]).toHaveProperty('asin');
    expect(res.data[0]).not.toHaveProperty('parentAsin');
    expect(res.data[0]).not.toHaveProperty('childAsin');
    expect(res.data[0].salesByAsin).not.toHaveProperty('orderedProductSales');
  });
});
