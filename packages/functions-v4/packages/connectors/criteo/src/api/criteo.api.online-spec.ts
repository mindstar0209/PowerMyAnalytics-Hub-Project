import {CriteoAPIClient} from './criteo.api';
import {CriteoAuth} from '../auth/criteo.auth';
import {CriteoAccount} from '../criteo.account';
import {accountsService} from '@pma-functions/core/src/services';
import {criteoRequiredDimensions, criteoRequiredMetrics} from '../connectors/criteo/constants';

describe('Criteo API', () => {
  let account: CriteoAccount;
  let setTokenSpy: jest.SpyInstance;

  beforeAll(() => {
    account = {
      // criteo-8c9b9dfa35c24103a572d24591ae72f2_EUR
      advertisers: [{id: '22708'}],
      currency: 'EUR',
      token: {
        expires_at: new Date('1970-01-01'), // always expired, enforce refresh token
        expires_in: 900,
        credentials: {
          clientId: '8c9b9dfa35c24103a572d24591ae72f2',
          clientSecret: 'lJjByvMwm1RGfnDpIFOrB+WZw56kktjwCxZTmea3La5H',
        },
      },
    } as unknown as CriteoAccount;
  });

  beforeEach(async () => {
    setTokenSpy = jest.spyOn(accountsService, 'setToken').mockReturnValue(Promise.resolve([]));

    // refresh token
    account.token = await new CriteoAuth().getTokenByData(account);
  });

  afterEach(() => {
    setTokenSpy.mockClear();
  });

  it('should get criteo sub-accounts for config', async () => {
    const client = new CriteoAPIClient(account);

    const data = await client.advertisers();

    expect(data.length).toBeGreaterThan(0);
    expect(data.every(datum => datum['id'])).toBeTruthy();
    expect(data.every(datum => datum['name'])).toBeTruthy();
  }, 100000);

  it('should get campaigns report', async () => {
    const client = new CriteoAPIClient(account);

    const dimensions = criteoRequiredDimensions;
    const metrics = criteoRequiredMetrics;
    const report = await client.campaignsReport({
      advertiserIds: '22708',
      currency: account.currency,
      startDate: '2022-04-25',
      endDate: '2022-04-27',
      format: 'JSON',
      dimensions,
      metrics,
    });

    expect(report).toBeDefined();
    expect(report.data.length).toEqual(1);

    expect(dimensions.every((d: string) => report.data[0][d])).toBeTruthy();
    expect(metrics.every((m: string) => report.data[0][m])).toBeTruthy();

    expect(report.data[0].Currency).toEqual(account.currency);
  }, 100000);
});
