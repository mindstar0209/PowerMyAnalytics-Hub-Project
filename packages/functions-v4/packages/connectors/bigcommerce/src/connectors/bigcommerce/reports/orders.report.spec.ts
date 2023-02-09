import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceConnector} from '../bigcommerce.connector';
import {BigCommerceOrdersReport, BigCommerceOrdersReportConfig} from './orders.report';
import fs from 'fs';
import path from 'path';
import {BigCommerceAPIClient} from '../../../api/bigcommerce.api';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';

describe('BigCommerceOrdersReport', () => {
  const account = {
    id: '123456',
    token: {
      access_token: 'x13wi1fn1xvumtz64d52gn7snzupw2',
    },
  } as unknown as BigCommerceAccount;

  let report: BigCommerceOrdersReport;
  let dateRange: DateRange;
  let config: BigCommerceOrdersReportConfig;
  const data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'test-assets', 'orders_report.json'))));

  beforeEach(() => {
    report = new BigCommerceOrdersReport();
    dateRange = {start: new Date('2023-01-01'), end: new Date('2023-02-01')};
    config = {type: 'orders'};
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        filter: 'created',
        store_id: '123456',
      },
      {
        filter: 'modified',
        store_id: '123456',
      },
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockBigCommerceAPI {
      async ordersReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockBigCommerceAPI() as unknown as BigCommerceAPIClient;
    jest.spyOn(BigCommerceAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'ordersReport');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new BigCommerceConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new BigCommerceOrdersReport(),
    () => setupMockReport(() => new DataResponse(data)),
    'some_date_field_affected_by_timezone' // TODO
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras with created type', async () => {
    config.filter = 'created';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {
        filter: 'created',
        page: 1000,
        type: 'orders',
      }
    );

    expect(res).toEqual(new DataResponse([], []));
  });

  it('should pass extras with modified', async () => {
    config.filter = 'modified';

    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      {end: dateRange.end, start: dateRange.start},
      {
        filter: 'modified',
        page: 1000,
        type: 'orders',
      }
    );

    expect(res).toEqual(new DataResponse([], []));
  });
});
