import {arrayToString, TikTokAPIClient} from './tiktok.api';
import {TikTokAccount} from '../tiktok.account';
import {TikTokAuth} from '../auth/tiktok.auth';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {database, firestore} from '@pma-functions/core/src/firebase';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {tiktokAdsMetrics, tiktokAudienceMetrics, tiktokDimensions} from '../connectors/tiktok/constants';
import {toShortISO} from '@pma/shared/utils/date/date';
import {TikTokInsightsParams} from '../connectors/tiktok/reports/_baseInsightsReports';
import {TikTokDimensionParams} from '../connectors/tiktok/reports/_baseDimensionsReport';

describe('TikTok API', () => {
  let account: TikTokAccount;

  let client: TikTokAPIClient;
  const auth = new TikTokAuth();
  let dateRange: DateRange;
  let insightsParams: TikTokInsightsParams;
  const dimensions: string[] = [];

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    TikTokAPIClient.rtdb = database();

    const accountSnapshot = await accountsService.get('tiktok-7091196871386137601');
    account = await auth.getAccount(accountSnapshot);
    dateRange = {start: new Date('2023-03-22'), end: new Date('2023-04-21')};
  }, 100000);

  beforeEach(() => {
    client = new TikTokAPIClient(account);
  });

  it('should return client sub accounts', async () => {
    const accounts = await client.accounts();

    expect(accounts).toBeDefined();
  }, 10000);

  it('should get account', async () => {
    const user = await client.user();

    expect(user.create_time).toEqual(1651107442);
    expect(user.core_user_id).toEqual('7091196871386137601');
    expect(user.display_name).toEqual('user3961671509598');
    expect(user.email).toEqual('c***g@gmail.com');
  }, 10000);

  describe('TikTok insights reports', () => {
    beforeEach(async () => {
      insightsParams = {
        advertiser_id: '7104045168843653122',
        report_type: 'AUDIENCE',
        data_level: 'AUCTION_ADVERTISER',
        start_date: toShortISO(dateRange.start),
        end_date: toShortISO(dateRange.end),
        metrics: arrayToString(tiktokAudienceMetrics),
        dimensions: arrayToString(dimensions),
        page_size: 1000,
      };
    });

    it('should get ads insights report', async () => {
      insightsParams.report_type = 'BASIC';
      insightsParams.data_level = 'AUCTION_AD';
      insightsParams.dimensions = '["ad_id","stat_time_day"]';
      insightsParams.metrics = arrayToString(tiktokAdsMetrics.concat(['campaign_id', 'adgroup_id']));
      const res = await client.insightsReports(insightsParams);

      expect(res.data).toBeDefined();
    });

    it('should get age gender insights report', async () => {
      insightsParams.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_age_gender']));
      const res = await client.insightsReports(insightsParams);

      expect(res.data).toBeDefined();
    });

    it('should get ads country code insights report', async () => {
      insightsParams.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_platform']));
      const res = await client.insightsReports(insightsParams);

      expect(res.data).toBeDefined();
    });

    it('should get ads placement insights report', async () => {
      insightsParams.dimensions = arrayToString(dimensions.concat(tiktokDimensions['ads_placement']));
      const res = await client.insightsReports(insightsParams);

      expect(res.data).toBeDefined();
    });
  });

  describe('TikTok dimensions reports', () => {
    let dimensionsParams: TikTokDimensionParams;
    beforeEach(async () => {
      dimensionsParams = {
        advertiser_id: '7104045168843653122',
        page_size: 1000,
      };
    });

    it('should get campaigns dimensions', async () => {
      const res = await client.dimensionsReport('campaign/get/', dimensionsParams);

      expect(res.data).toBeDefined();
    });

    it('should get ads groups dimensions', async () => {
      const res = await client.dimensionsReport('adgroup/get/', dimensionsParams);
      expect(res.data).toBeDefined();
    });

    it('should get ads dimensions', async () => {
      dimensionsParams.filtering = JSON.stringify({primary_status: 'STATUS_ALL'});
      const res = await client.dimensionsReport('ad/get/', dimensionsParams);
      expect(res.data).toBeDefined();
    }, 10000);
  });
});
