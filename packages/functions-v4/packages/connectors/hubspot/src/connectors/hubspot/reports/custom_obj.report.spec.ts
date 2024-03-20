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
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';
import {HubspotCustomObjectsReport} from './custom_obj.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {equallySplitTime} from '@pma-functions/shared/src/split-date-range/split-date-range';

describe('CustomObjectsReport', () => {
  const account = {
    id: '123456',
    scopes: [],
    customObjects: {
      custom_obj_mecum_ticket: {
        id: '123',
        name: 'Reviews',
        properties: [{description: 'test', label: 'test', name: 'customer_id', type: 'number'}],
      },
    },
    dealOwners: {
      401820779: {
        label: 'test owner 1',
        stages: {
          123: 'Interview',
        },
      },
      10780828788: {
        label: 'test owner 2',
        stages: {
          456: 'Closed Lost - Rejected',
        },
      },
    },
    timezone: 'America/Los_Angeles',
  } as unknown as HubspotAccount;

  let report: HubspotCustomObjectsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotCustomObjectsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {
      type: 'custom_obj_mecum_ticket',
      fields: ['custom_obj_mecum_ticket', 'custom_obj_mecum_ticket_auction_id'],
    };
    data = dataFromFile(path.resolve(__dirname, 'test-assets/custom_objects.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async customObject(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'customObject');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    {...account, timezone: undefined}, // custom object report require account.customObjects
    new HubspotConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new HubspotCustomObjectsReport(),
    () => setupMockReport(() => new DataResponse(data.results)),
    'date',
    {type: 'custom_obj_mecum_ticket', fields: ['custom_obj_mecum_ticket', 'custom_obj_mecum_ticket_auction_id']}
  );

  it('should get an empty report for empty custom objects', async () => {
    setupMockReport(() => new DataResponse({results: []}));

    const res = await report.report({...account, customObjects: undefined}, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));
    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(
      '123',
      {
        ...config,
        page: 1000,
        filter: 'created',
      },
      dateRange,
      ['auction_id']
    );

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('extras should be DateSplitComplexResponse', async () => {
    const extras = equallySplitTime(dateRange).map((dr: DateRange) => new DateSplitComplexResponse(dr.start, dr.end));
    setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => new DataResponse(data.results));

    const res = await report.report(account, dateRange, config);
    const deal = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(deal.date).toEqual('2023-11-21T05:36:34');
  });
});
