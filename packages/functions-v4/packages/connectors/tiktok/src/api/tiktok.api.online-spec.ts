import {TikTokAPIClient} from './tiktok.api';
import {TikTokAccount} from '../tiktok.account';
import {TikTokAuth} from '../auth/tiktok.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {
  arrayToString,
  tiktokAdsMetrics,
  tiktokAudienceMetrics,
  TikTokDimensionParams,
  tiktokDimensions,
  tiktokLevels,
  insightsReportsParams,
} from '../connectors/tiktok/constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';

describe('TikTok API', () => {
  let account = {} as TikTokAccount;

  let client: TikTokAPIClient;
  const auth = new TikTokAuth();
  let dateRange: DateRange;
  let params: insightsReportsParams;
  let metrics: string[];
  const dimensions: string[] = [];

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    TikTokAPIClient.rtdb = database();

    const accountSnapshot = await accountsService.get('tiktok-7091196871386137601');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-01-20'), end: new Date('2023-04-21')};
    metrics = tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']);

    params = {
      advertiser_id: '7104045168843653122',
      report_type: 'BASIC',
      data_level: 'AUCTION_AD',
      start_date: toShortISO(dateRange.start),
      end_date: toShortISO(dateRange.end),
      metrics: arrayToString(metrics),
      dimensions: arrayToString(dimensions),
      page_size: 1000,
      page: 1,
    };
  }, 100000);

  beforeEach(() => {
    class MockDatabaseReference {
      // Implement mock functions used in the tests
      child() {
        // Return a mock child reference
        return this;
      }

      transaction() {
        // Implement mock transaction logic
        return {sec: 123, count: 0};
      }

      // Add other mock functions used in the TikTokAPIClient class if necessary
    }

    class MockDatabase {
      // Implement mock functions used in the tests
      ref() {
        // Return a mock database reference
        return new MockDatabaseReference();
      }

      // Add other mock functions used in the TikTokAPIClient class if necessary
    }

    client = new TikTokAPIClient(account);
    const admin = {
      database: () => new MockDatabase(),
    };
    return admin as any;
  });

  it('should return all sub accounts', async () => {
    const accounts = await client.accounts();

    expect(accounts).toBeDefined();
  }, 10000);

  it('should get account information', async () => {
    const me = await client.me();
    const res = me.data;

    expect(res.create_time).toEqual(1651107442);
    expect(res.core_user_id).toEqual('7091196871386137601');
    expect(res.display_name).toEqual('user3961671509598');
    expect(res.email).toEqual('c***g@gmail.com');
    expect(res.avatar_url).toEqual('');
  }, 10000);

  it('should get ads information', async () => {
    params.dimensions = arrayToString(['ad_id']);
    const res = await client.insightsReports(params);
    expect(res.data).toBeDefined();
  });

  it('should get ads information', async () => {
    const possibleLevels = subsetFields(tiktokDimensions['ads'], ['reach']);
    const levelDimension = possibleLevels.length > 0 ? possibleLevels[0] : 'advertiser_id'; // allow for the use field as a scorecard on advertiser level
    params.data_level = tiktokLevels[levelDimension];
    params.dimensions = arrayToString([levelDimension]);

    const metricsDimensions = possibleLevels.slice(1); // dimensions which can only be requested as metrics
    const metricsFields = subsetFields(tiktokAdsMetrics, ['reach']);
    params.metrics = arrayToString(metricsDimensions.concat(metricsFields));

    const res = await client.insightsReports(params);

    expect(res.data).toBeDefined();
  });

  describe('TikTok ads, age gender, ads country code, ads platform, ads placement', () => {
    beforeAll(async () => {
      dimensions.push('advertiser_id');
      params.metrics = arrayToString(tiktokAudienceMetrics);
      params.data_level = 'AUCTION_ADVERTISER';
      params.report_type = 'AUDIENCE';
    });

    it('should get ads age gender information', async () => {
      params.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_age_gender']));
      const res = await client.insightsReports(params);

      expect(res.data).toBeDefined();
    });

    it('should get ads country code information', async () => {
      params.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_country_code']));
      const res = await client.insightsReports(params);

      expect(res.data).toBeDefined();
    });

    it('should get ads platform information', async () => {
      params.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_platform']));
      const res = await client.insightsReports(params);

      expect(res.data).toBeDefined();
    });

    it('should get ads placement information', async () => {
      params.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_placement']));
      const res = await client.insightsReports(params);

      expect(res.data).toBeDefined();
    });
  });

  describe('TikTok Dimension', () => {
    let paramsDimension: TikTokDimensionParams;
    beforeAll(async () => {
      paramsDimension = {
        advertiser_id: '7104045168843653122',
        page_size: 1000,
        page: 1,
      };
    });

    it('should get campaigns Dimensions', async () => {
      const res = await client.campaignsDimensionsReport(paramsDimension);

      expect(res.data).toBeDefined();
    });

    it('should get ads groups Dimensions', async () => {
      const res = await client.adsgroupsDimensionsReport(paramsDimension);
      expect(res.data).toBeDefined();
    });

    it('should get ads Dimensions', async () => {
      paramsDimension.filtering = JSON.stringify({primary_status: 'STATUS_ALL'});
      const res = await client.adsDimensionsReport(paramsDimension);

      expect(res.data).toBeDefined();
    }, 10000);
  });
});
