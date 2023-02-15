import {OutbrainAPIClient} from './outbrain.api';
import {OutbrainAccount, OutbrainSubAccount} from '../outbrain.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {OutbrainAuth} from '../auth/outbrain.auth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {OutbrainCampaignsReportConfig} from '../connectors/outbrain/reports/_base.report';

describe('Outbrain API', () => {
  let account = {} as OutbrainAccount;
  let marketer: OutbrainSubAccount;
  let client: OutbrainAPIClient;
  const auth = new OutbrainAuth();
  let config: OutbrainCampaignsReportConfig;
  let dateRange: DateRange;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('outbrain-andreas-ahlfeldt@h-2-f-de');
    account = await auth.getAccount(accountSnapshot);
    marketer = {
      name: 'H2F Kommunikationsagentur',
      id: '008f6230638b4aa8315225cad9f80734ac',
      custom: [
        'Registration Kilometerzähler',
        'XMAS Gewinnspiel 2021 Teilnahme',
        '30 Seconds',
        '60 Seconds',
        '90 Seconds',
        '120 Seconds',
      ],
    };
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new OutbrainAPIClient(account);
    dateRange = {start: new Date('2022-12-01'), end: new Date('2023-02-01')};
    config = {type: 'performance', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
  });

  // TODO: test API methods

  it('should get marketers information', async () => {
    const marketers = await client.marketers();
    const marketerFromAPI = marketers.find(a => a.id === marketer.id);

    expect(marketerFromAPI).toBeDefined();

    expect(marketers.every(datum => datum['id'])).toBeTruthy();
    expect(marketers.every(datum => datum['name'])).toBeTruthy();
    expect(marketers.length).toEqual(3);

    expect(marketerFromAPI!.name).toEqual(marketer.name);
    expect(marketerFromAPI!.custom).toEqual(marketer.custom);
  });

  it('should return campaigns report', async () => {
    config = {type: 'campaigns', marketer_id: '008f6230638b4aa8315225cad9f80734ac'};
    const campaignsReport = await client.campaigns(marketer.id, 0);

    expect(campaignsReport.data).toBeDefined();
  });

  it('should return performance report', async () => {
    const performance = await client.performance(dateRange, config, 'periodic', {breakdown: 'daily'});

    expect(performance.data).toBeDefined();
  });

  it('should return performance_publishers report', async () => {
    const performance_publishers = await client.performance(dateRange, config, 'publishers');

    expect(performance_publishers.data).toBeDefined();
  });

  it('should return performance_platforms report', async () => {
    const performance_platforms = await client.performance(dateRange, config, 'platforms');

    expect(performance_platforms.data).toBeDefined();
  });

  it('should return performance_geo report', async () => {
    const performance_geo = await client.performance(dateRange, config, 'geo', {breakdown: 'region'});

    expect(performance_geo.data).toBeDefined();
  });

  it('should return performance_content report', async () => {
    const performanceContent = await client.performanceContent(dateRange, config);

    expect(performanceContent.data).toBeDefined();
  });
});
