import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {ShopifyConnector} from '../shopify.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyBaseReport} from './_base.report';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {Bucket} from '@google-cloud/storage';
import {v4 as uuid} from 'uuid';
import {AsyncDataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';

export function setupMockReport(func: CallableFunction) {
  class MockShopifyAPIClient {
    async bulkOperationStatus(...args: any[]) {
      return func(...args);
    }
  }

  const api = new MockShopifyAPIClient() as unknown as ShopifyAPIClient;
  jest.spyOn(ShopifyAuth, 'getClient').mockImplementation(() => api);
  jest.spyOn(api, 'bulkOperationStatus');
}

export async function setupMockReportURL(bucket: Bucket, fileData: string) {
  const file = bucket.file(`${uuid()}.json`);
  await file.save(fileData);
  return file.publicUrl();
}

export function testShopifyBaseReport(report: ShopifyBaseReport, fileData: string) {
  const account = {id: '123456'} as unknown as ShopifyAccount;
  const testEnvironment = setupFirebaseTestEnvironment();

  // Setup mock report
  jest.spyOn(report, 'report').mockResolvedValue(new AsyncDataResponse({}));

  testConnectorReport(
    account,
    new ShopifyConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    report,
    () =>
      setupMockReport(async () => {
        const url = await setupMockReportURL(testEnvironment.bucket, fileData);
        return {url, status: 'COMPLETED'};
      }),
    'date'
  );
}
