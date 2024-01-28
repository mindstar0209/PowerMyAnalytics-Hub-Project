import {CriteoCampaignsReport, CriteoCampaignsReportConfig} from './campaigns.report';
import {CriteoAuth} from '../../../auth/criteo.auth';
import {CriteoAPIClient} from '../../../api/criteo.api';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {CriteoAccount} from '../../../criteo.account';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {CriteoConnector} from '../criteo.connector';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('CriteoCampaignsReport', () => {
  const account = {
    currency: 'ILS',
    advertisers: [{id: '1'}, {id: '2'}],
    token: {access_token: '123'},
  } as unknown as CriteoAccount;

  let report: CriteoCampaignsReport;
  let dateRange: DateRange;
  let config: CriteoCampaignsReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new CriteoCampaignsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', account_id: '1'};
    data = [
      {
        AdvertiserId: '22708',
        Advertiser: 'The Corcoran Group US',
        AdsetId: '235761',
        Adset: 'Franchise Monthly - Denver - Corcoran Perry & Co - Site Retargeting',
        Day: '2022-04-26',
        Month: '2022-04-01',
        Currency: 'EUR',
        Clicks: '43',
        Displays: '9308',
        ViewableDisplays: '5710',
        NonViewableDisplays: '3549',
        UntrackableDisplays: '49',
        AdvertiserCost: '54.5339',
        QualifiedVisits: '2',
        Visits: '18',
        CostPerVisit: '3.0297',
        BounceRate: '0.8889',
        PotentialDisplays: '1875050',
        OverallCompetitionWin: '0.005',
        SalesClientAttribution: '0',
      },
      {
        AdvertiserId: '22708',
        Advertiser: 'The Corcoran Group US',
        AdsetId: '235750',
        Adset: 'Franchise Monthly - Central Florida - Corcoran Premier Realty - Site Retargeting',
        Day: '2022-04-26',
        Month: '2022-04-01',
        Currency: 'EUR',
        Clicks: '28',
        Displays: '6997',
        ViewableDisplays: '4261',
        NonViewableDisplays: '2669',
        UntrackableDisplays: '67',
        AdvertiserCost: '36.9707',
        QualifiedVisits: '1',
        Visits: '15',
        CostPerVisit: '2.4647',
        BounceRate: '0.9333',
        PotentialDisplays: '2219050',
        OverallCompetitionWin: '0.0032',
        SalesClientAttribution: '0',
      },
    ];
  });

  it('should get empty queries', async () => {
    const accountWithNoAdvertisers = {...account};
    delete accountWithNoAdvertisers.advertisers;
    const queries = report.queries(accountWithNoAdvertisers as any);

    expect(queries).toEqual([]);
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([
      {account_id: '1', Currency: 'ILS'},
      {account_id: '2', Currency: 'ILS'},
    ]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockCriteoAPI {
      async campaignsReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockCriteoAPI() as unknown as CriteoAPIClient;
    jest.spyOn(CriteoAuth, 'getClient').mockImplementation(() => api);

    reportSpy = jest.spyOn(api, 'campaignsReport');
    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new CriteoConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new CriteoCampaignsReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get report with formatted month field', async () => {
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);

    expect(res.data[0].Month).toMatch(/^\d{6}$/);
  });

  it('should get report with required fields', async () => {
    setupMockReport(() => new DataResponse(data));
    config.fields = ['Impressions'];

    await report.report(account, dateRange, config);

    expect(reportSpy).toBeCalledWith(
      expect.objectContaining({
        dimensions: ['AdvertiserId'],
        metrics: ['Clicks', 'Displays'],
      })
    );
  });

  it('should get report with live breakdowns', async () => {
    setupMockReport(() => new DataResponse(data));
    config.fields = ['Device'];

    await report.report(account, dateRange, config);

    expect(reportSpy).toBeCalledWith(
      expect.objectContaining({
        dimensions: ['AdvertiserId', 'Device'],
      })
    );
  });
});
