import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {ShopifyConnector} from '../shopify.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyBaseReport} from './_base.report';
import {ShopifyAPIClient} from '../../../api/shopify.api';
import {ShopifyAuth} from '../../../auth/shopify.auth';
import {Bucket} from '@google-cloud/storage';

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
  const file = bucket.file('shopify-test-report.json'); // TODO maybe should be dynamic file name
  await file.save(fileData);
  return file.publicUrl();
}

export function testShopifyBaseReport(report: ShopifyBaseReport, fileData: string) {
  const testEnvironment = setupFirebaseTestEnvironment();

  testConnectorReport(
    new ShopifyConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    report,
    () =>
      setupMockReport(async () => {
        const url = await setupMockReportURL(testEnvironment.bucket, fileData);
        return {url, status: 'COMPLETED'};
      }),
    'date'
  );
}
