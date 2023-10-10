import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotLandingPagesDimensionsReport} from './landing_pages_dimensions.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotLandingPagesDimensionsReport', () => {
  const account = {id: '123456'} as unknown as HubspotAccount;

  let report: HubspotLandingPagesDimensionsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotLandingPagesDimensionsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'landing_pages_dimensions'};
    data = new DataResponse(dataFromFile(path.resolve(__dirname, 'test-assets/landing_pages_dimensions.json')));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async landingPagesDimensions(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'landingPagesDimensions');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotLandingPagesDimensionsReport(),
    () => setupMockReport(() => data),
    undefined,
    {type: 'landing_pages_dimensions'}
  );

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct reportQueries', async () => {
    const queries = report.reportQueries(account as any);

    const query = queries[0];

    expect(query.account_id).toEqual('123456');
  });

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse({objects: []}));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse(2000)];

    const reportSpyOn = setupMockReport(() => new DataResponse({objects: []}, extras));

    const res = await report.report(account, dateRange, {...config, page: 1000});

    expect(reportSpyOn).toHaveBeenCalledWith(1000);

    expect(res).toEqual(new DataResponse([], extras));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const landingPageDimension = res.data[0].landing_page;

    expect(res.data.length).toBeGreaterThan(0);
    expect(landingPageDimension.id).toEqual('129566392332');
    expect(landingPageDimension.name).toEqual('LP - Mailinglijst Patrick');
    expect(landingPageDimension.description).toEqual('mock meta description');
    expect(landingPageDimension.author).toEqual('patrick@presult.nl');
    expect(landingPageDimension.author_name).toEqual('Patrick Riemers');
    expect(landingPageDimension.image).toEqual(
      'https://cdn1.hubspot.net/hubshotv3/prod/e/0/f6fec634-cae3-4c11-a10c-87a38a9f1bd8.png'
    );
    expect(landingPageDimension.absolute_url).toEqual('https://grow.presult.nl/lp-mailinglijst-patrick');
    expect(landingPageDimension.live_domain).toEqual('grow.presult.nl');
    expect(landingPageDimension.publish_date).toEqual(new Date(1691756159899));
  });
});
