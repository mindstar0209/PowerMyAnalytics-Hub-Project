import {
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotLineItemsReport} from './line_items.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotLineItemsReport', () => {
  const account = {
    id: '123456',
    timezone: 'Europe/London',
    customproperties: {line_items: [{name: 'lineItemId'}]},
  } as unknown as HubspotAccount;

  let report: HubspotLineItemsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'line_items'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/line_items.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getCustomObjects(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getCustomObjects');

    return reportSpy;
  }

  function setupMockReportFunctions(func: CallableFunction, secondFunc: CallableFunction) {
    class MockHubspotAPI {
      async getCustomObjects(...args: any[]) {
        return func(...args);
      }

      async getAssociations(...args: any[]) {
        return secondFunc(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getCustomObjects');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotLineItemsReport(),
    () =>
      setupMockReportFunctions(
        () => new DataResponse(data.data, [], account.timezone),

        () =>
          new DataResponse({
            results: [
              {
                id: '5557441801',
                from: {
                  id: '1800049982',
                },
                to: [
                  {
                    id: '1800049983',
                  },
                ],
              },
            ],
          })
      ),
    'createdate',
    {type: 'line_items'}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {
        account_id: '123456',
        filter: 'created',
      },
      {
        account_id: '123456',
        filter: 'modified',
      },
    ]);
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('line_items', {
      after: 1000,
      filterGroups: [{}],
      limit: 100,
      properties: [
        'hs_object_id',
        'createdate',
        'hs_createdate',
        'hs_recurring_billing_end_date',
        'hs_recurring_billing_start_date',
        'hs_lastmodifieddate',
        'amount',
        'description',
        'discount',
        'hs_acv',
        'hs_discount_percentage',
        'hs_images',
        'hs_line_item_currency_code',
        'hs_pre_discount_amount',
        'hs_product_id',
        'hs_sku',
        'hs_tcv',
        'hs_total_discount',
        'hs_url',
        'name',
        'price',
        'quantity',
        'tax',
      ],
    });

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    function setupMockReport(func: CallableFunction, secondFunc: CallableFunction) {
      class MockHubspotAPI {
        async getCustomObjects(...args: any[]) {
          return func(...args);
        }

        async getAssociations(...args: any[]) {
          return secondFunc(...args);
        }
      }

      const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
      jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'getCustomObjects');

      return reportSpy;
    }

    setupMockReport(
      () => data,
      () =>
        new DataResponse({
          results: [
            {
              id: '5557441801',
              from: {
                id: '1800049982',
              },
              to: [
                {
                  id: '1800049983',
                },
              ],
              properties: {
                createdate: '2021-06-28T14:51:37.466Z',
                hs_lastmodifieddate: '2021-06-28T15:06:22.338Z',
                hs_object_id: '1800049984',
              },
              createdAt: '2021-06-28T14:51:37.466Z',
              updatedAt: '2021-06-28T15:06:22.338Z',
              archived: false,
            },
          ],
        })
    );

    const res = await report.report(account, dateRange, config);

    const line = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(line.line_item_hs_object_id).toEqual('1800049982');
    expect(line.deal_hs_object_id).toEqual('1800049983');
  });

  it('should return extras', async () => {
    function setupMockReport(func: CallableFunction, secondFunc: CallableFunction) {
      class MockHubspotAPI {
        async getCustomObjects(...args: any[]) {
          return func(...args);
        }

        async getAssociations(...args: any[]) {
          return secondFunc(...args);
        }
      }

      const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
      jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'getCustomObjects');

      return reportSpy;
    }

    setupMockReport(
      () => new DataResponse(data.data, [new DateSplitComplexResponse(dateRange.start, dateRange.end, false)]),
      () => new DataResponse({results: []})
    );

    const res = await report.report(account, dateRange, config);

    expect(res.extras).toBeDefined();
  });
});
