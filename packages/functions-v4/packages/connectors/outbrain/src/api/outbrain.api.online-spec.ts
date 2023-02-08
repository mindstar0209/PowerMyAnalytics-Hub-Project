import {OutbrainAPIClient} from './outbrain.api';
import {OutbrainAccount, OutbrainSubAccount} from '../outbrain.account';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {OutbrainAuth} from '../auth/outbrain.auth';

describe('Outbrain API', () => {
  let account = {} as OutbrainAccount;
  let marketer: OutbrainSubAccount;
  let client: OutbrainAPIClient;
  const auth = new OutbrainAuth();
  // let dateRange: DateRange;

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
    // dateRange = {start: new Date('2023-01-03'), end: new Date('2023-01-04')};
  });

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new OutbrainAPIClient(account);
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
    const campaignsReport = await client.campaigns(marketer.id, 0);

    expect(campaignsReport.data).toBeDefined();
  });
});
