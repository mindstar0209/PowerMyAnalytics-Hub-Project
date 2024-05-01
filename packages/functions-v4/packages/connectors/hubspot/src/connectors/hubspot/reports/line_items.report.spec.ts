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
import {equallySplitTime} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {expect} from 'expect';

describe('HubspotLineItemsReport', () => {
  const account = {
    id: '123456',
    timezone: 'Europe/London',
    customproperties: {line_items: [{name: 'lineItemId'}]},
    scopes: ['e-commerce', 'crm.objects.line_items.read'],
  } as unknown as HubspotAccount;

  let report: HubspotLineItemsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotLineItemsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/line_items.json'));
    account.scopes = ['e-commerce', 'crm.objects.line_items.read'];
  });

  function setupMockReport(func: CallableFunction, secondFunc?: CallableFunction) {
    class MockHubspotAPI {
      async searchByType(...args: any[]) {
        return func(...args);
      }

      async associations(...args: any[]) {
        return secondFunc!(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'searchByType');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new HubspotLineItemsReport(),
    () =>
      setupMockReport(
        () => new DataResponse(data, [], account.timezone),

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

  it('should get the correct queries', () => {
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

  it('should get the correct report queries', () => {
    const queries = report.reportQueries(account as any);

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

  describe.each(['e-commerce', 'crm.objects.line_items.read'])('client for "%s" scope', (scope: string) => {
    it('should be called', async () => {
      account.scopes = [scope];
      const reportSpyOn = setupMockReport(() => new DataResponse([]));

      await report.report(account, dateRange, config);

      expect(reportSpyOn).toHaveBeenCalled();
    });
  });

  it('should get an empty report in case of missing scopes', async () => {
    setupMockReport(() => new DataResponse({results: []}));
    account.scopes = [];
    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith('line_items', {page: 1000}, dateRange, expect.any(Array));

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('extras should be DateSplitComplexResponse', async () => {
    const extras = equallySplitTime(dateRange).map((dr: DateRange) => new DateSplitComplexResponse(dr.start, dr.end));
    setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    function setupMockReport(func: CallableFunction, secondFunc: CallableFunction) {
      class MockHubspotAPI {
        async searchByType(...args: any[]) {
          return func(...args);
        }

        async associations(...args: any[]) {
          return secondFunc(...args);
        }
      }

      const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
      jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
      reportSpy = jest.spyOn(api, 'searchByType');

      return reportSpy;
    }

    setupMockReport(
      () => new DataResponse(data),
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

  it('should return DateSplitComplexResponse', async () => {
    setupMockReport(
      () => new DataResponse(data, [new DateSplitComplexResponse(dateRange.start, dateRange.end, false)]),
      () => new DataResponse({results: []})
    );

    const res = await report.report(account, dateRange, config);

    expect(res.extras).toBeDefined();
  });
});
