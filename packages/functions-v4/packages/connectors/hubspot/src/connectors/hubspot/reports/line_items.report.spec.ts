import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector, HubSpotReportDataConfig} from '../hubspot.connector';
import {HubspotLineItemsReport} from './line_items.report';
import {extractDataFromFile} from './utils';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubspotAuth} from '../../../auth/hubspot.auth';

describe('HubspotLineItemsReport', () => {
  const account = {id: '123456'} as unknown as HubspotAccount;

  let report: HubspotLineItemsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'line_items'};
    data = extractDataFromFile('test-assets/line_items_Report.json');
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async getCustomObjects(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubspotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'getCustomObjects');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotLineItemsReport(),
    () => setupMockReport(() => extractDataFromFile('test-assets/line_items_Report.json')),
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

    expect(reportSpyOn).toHaveBeenCalledWith('line_items', 'line_items', {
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
    setupMockReport(() => data);
    //TODO mock 2 api calls?
    const res = await report.report(account, dateRange, config);
    //TODO GET REAL DATA
    expect(res).toBeDefined();
  });
});
