import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {HubspotAccount} from '../../../hubspot.account';
import {HubspotConnector} from '../hubspot.connector';
import {HubspotEmailsStatsReport} from './emails_stats.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {HubspotAPIClient} from '../../../api/hubspot.api';
import {HubSpotAuth} from '../../../auth/hubspot.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {HubSpotReportDataConfig} from '../constants';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('HubspotEmailsStatsReport', () => {
  const account = {id: '123456', scopes: []} as unknown as HubspotAccount;
  let report: HubspotEmailsStatsReport;
  let dateRange: DateRange;
  let config: HubSpotReportDataConfig;
  let data: Dictionary;
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new HubspotEmailsStatsReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'emails_stats'};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/emails_stats.json'));
  });

  function setupMockReport(func: CallableFunction) {
    class MockHubspotAPI {
      async emailStatistics(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockHubspotAPI() as unknown as HubspotAPIClient;
    jest.spyOn(HubSpotAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'emailStatistics');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new HubspotConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new HubspotEmailsStatsReport(),
    () => setupMockReport(() => new DataResponse(data)),
    undefined,
    {type: 'emails_stats', page: 0}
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
    setupMockReport(() => new DataResponse(data));

    const res = await report.report(account, dateRange, config);
    const emailStat = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(emailStat.date).toEqual(toShortISO(new Date()));
    expect(emailStat.publishDate).toEqual(new Date('2023-08-30T09:02:00.000Z'));
    expect(emailStat.campaignName).toEqual('Nieuwsbrief');
    expect(emailStat.campaignUtm).toEqual('Nieuwsbrief');
    expect(emailStat.name).toEqual('Nieuwsbrief Augustus');
    expect(emailStat.primaryEmailCampaignId).toEqual(272155544);
    expect(emailStat.reportId).toEqual(132043710268);
    expect(emailStat.subject).toEqual('5 lessen uit 10 jaar ondernemen');
    expect(emailStat.url).toEqual('https://nieuws.presult.nl/-temporary-slug-0e51a294-af15-444c-bd2a-cccaa4980dbf');
    expect(emailStat.fromName).toEqual('Patrick Riemers');
    expect(emailStat.replyTo).toEqual('patrick@presult.nl');
    expect(emailStat.open_device_breakdown).toBeDefined();
    expect(emailStat.click_device_breakdown).toBeDefined();
  });
});
