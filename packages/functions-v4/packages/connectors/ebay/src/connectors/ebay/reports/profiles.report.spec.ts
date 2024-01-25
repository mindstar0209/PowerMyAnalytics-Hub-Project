import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {EbayAccount} from '../../../ebay.account';
import {EbayConnector} from '../ebay.connector';
import {EbayProfilesReport, EbayProfilesReportConfig} from './profiles.report';
import fs from 'fs';
import path from 'path';
import {EbayAPIClient} from '../../../api/ebay.api';
import {EbayAuth} from '../../../auth/ebay.auth';

describe('EbayProfilesReport', () => {
  const account = {id: '123456'} as unknown as EbayAccount;

  let report: EbayProfilesReport;
  let dateRange: DateRange;
  let config: EbayProfilesReportConfig;
  let data: any[];
  let reportSpy: jest.SpyInstance;

  beforeEach(() => {
    report = new EbayProfilesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'profiles'};
    data = JSON.parse(String(fs.readFileSync(path.join(__dirname, 'tests-assets', 'profiles.json'))));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{ebayId: '123456'}]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockEbayAPIClient {
      async profileReport(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockEbayAPIClient() as unknown as EbayAPIClient;
    jest.spyOn(EbayAuth, 'getClient').mockImplementation(() => api);
    reportSpy = jest.spyOn(api, 'profileReport');

    return reportSpy;
  }

  const testEnvironment = setupFirebaseTestEnvironment();

  testConnectorReport(
    account,
    new EbayConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    ),
    new EbayProfilesReport(),
    () => setupMockReport(() => new DataResponse(data))
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should build data', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]['MIN_DAYS_ON_SITE']).toBe(4800);
    expect(res.data[0]['MIN_TXN_COUNT']).toBe(1358);
  });

  it('should build metrics data', async () => {
    data = [
      {
        metrics: [
          {
            metricKey: 'MIN_DAYS_ON_SITE',
            name: 'Minimum days on site',
            value: 'null',
          },
          {
            metricKey: 'MIN_GMV',
            name: 'Sales amount',
            value: {
              value: '382361.48',
              currencyCodeEnum: 'USD',
            },
          },
        ],
        defaultProgram: true,
      },
    ];
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data[0]['MIN_DAYS_ON_SITE']).toEqual(null);
    expect(res.data[0]['MIN_GMV'].value).toEqual(382361.48);
  });

  it('should delete metrics key', async () => {
    setupMockReport(() => new DataResponse(data));
    const res = await report.report(account, dateRange, config);

    expect(res.data.every((d: any) => d.metrics)).toBeFalsy();
  });
});
