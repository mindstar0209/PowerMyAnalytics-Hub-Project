import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {ShopifyConnector} from '../shopify.connector';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {setupMockReport, setupMockReportURL} from './_base.report.spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ShopifyBaseReport} from './_base.report';

export function testShopifyBaseReport(report: ShopifyBaseReport, fileData: string) {
  const testEnvironment = setupFirebaseTestEnvironment();

  testConnectorReport(
    new ShopifyConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    report,
    () =>
      setupMockReport(async () => {
        const url = await setupMockReportURL(testEnvironment.bucket, fileData);
        return new DataResponse({url, status: 'COMPLETED'});
      }),
    'date'
  );
}
