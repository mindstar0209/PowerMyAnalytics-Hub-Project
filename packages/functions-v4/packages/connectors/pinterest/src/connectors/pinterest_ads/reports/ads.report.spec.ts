import {PinterestAdsAdsReport} from './ads.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {PinterestAPIClient} from '../../../api/pinterest.api';
import {PinterestAuth} from '../../../auth/pinterest.auth';
import {PinterestAdsDimensionsReportConfig} from './_dimensions.report';
import {PinterestAccount} from '../../../pinterest.account';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';

describe('PinterestAdsAdsReport', () => {
  let report: PinterestAdsAdsReport;
  let account: PinterestAccount;
  let dateRange: DateRange;
  let config: PinterestAdsDimensionsReportConfig;

  beforeEach(() => {
    report = new PinterestAdsAdsReport();
    account = {
      id: '123456',
      advertisers: [{id: '123456', name: 'Test Advertiser', currency: 'ILS'}],
    } as unknown as PinterestAccount;
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'campaigns', advertiser_id: '123'};
  });

  it('should create', async () => {
    expect(report).toBeTruthy();
  });

  function setupMockReport(func: CallableFunction) {
    class MockPinterestAPIClient {
      async dimensions(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockPinterestAPIClient() as unknown as PinterestAPIClient;
    jest.spyOn(PinterestAuth, 'getClient').mockImplementation(() => api);
  }

  it('should not parse utm parameters when no destination_url', async () => {
    setupMockReport(() => new DataResponse([{}]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: null,
          AD_GROUP_ID: null,
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {},
          utm: {},
        },
      ])
    );
  });

  it('should parse utm parameters from destination_url', async () => {
    const destination_url =
      'https://something.com?a=1&utm_source=source2&utm_medium=medium3&utm_campaign=campaign4&utm_content=content5&utm_term=term6';
    setupMockReport(() => new DataResponse([{destination_url}]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: null,
          AD_GROUP_ID: null,
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {
            destination_url,
          },
          utm: {
            source: 'source2',
            medium: 'medium3',
            campaign: 'campaign4',
            content: 'content5',
            term: 'term6',
          },
        },
      ])
    );
  });

  it('should parse partial utm parameters from destination_url', async () => {
    const destination_url = 'https://something.com?a=1&utm_source=source2&utm_medium=medium3';
    setupMockReport(() => new DataResponse([{destination_url}]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: null,
          AD_GROUP_ID: null,
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {
            destination_url,
          },
          utm: {
            source: 'source2',
            medium: 'medium3',
          },
        },
      ])
    );
  });

  it('should build data even if no destination_url', async () => {
    const destination_url = null;
    setupMockReport(() => new DataResponse([{destination_url}]));

    const res = await report.report(account, dateRange, config);
    expect(res).toEqual(
      new DataResponse([
        {
          CAMPAIGN_ID: null,
          AD_GROUP_ID: null,
          PIN_PROMOTION_ID: null,
          PIN_ID: null,
          ad: {
            destination_url,
          },
          utm: {},
        },
      ])
    );
  });
});
