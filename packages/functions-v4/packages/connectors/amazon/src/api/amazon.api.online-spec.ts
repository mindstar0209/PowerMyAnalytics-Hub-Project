import {AmazonAPIClient} from './amazon.api';
import {AmazonAdsAccount, AmazonAdsSubAccount} from '../amazon.account';
import {AmazonAuth} from '../auth/amazon.auth';
import {
  amazonAdsAsinsReportMetrics,
  amazonAdsMetrics,
  amazonAdsReportAdditionalMetrics,
  amazonAdsSBVideoMetrics,
  amazonFieldsLegacyToAPI,
} from '../connectors/amazon/constants';
import {accountsService, servicesInitFirebase} from '@pma-functions/core/src/services';
import {firestore} from '@pma-functions/core/src/firebase';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonAdsReportDataConfig} from '../connectors/amazon/reports/_baseDimensionsReport';
import {buildV2Body, buildV3Body} from '../connectors/amazon/reports/_basePerformanceReport';
import {dayTime} from '@pma/shared/utils/date/date';
import {AsyncComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

describe('Amazon Ads API', () => {
  const auth = new AmazonAuth();
  let account: AmazonAdsAccount;
  let profiles: AmazonAdsSubAccount;
  let client: AmazonAPIClient;
  let configSb: AmazonAdsReportDataConfig;
  let configSd: AmazonAdsReportDataConfig;
  let configSp: AmazonAdsReportDataConfig;
  let dateRange: DateRange;

  beforeAll(async () => {
    servicesInitFirebase(firestore());
    const accountSnapshot = await accountsService.get('amazon-amzn1-account-AHCTG73G2FNJFR46SKGHUGKLSBKQ');
    account = await auth.getAccount(accountSnapshot);
    profiles = {
      id: '4289742939489411',
      name: 'GreekInternetMarket',
      type: 'seller',
      marketplaceId: 'A2EUQ1WTGCTBG2',
      currency: 'CAD',
      timezone: 'America/Los_Angeles',
    };
    dateRange = {start: new Date(new Date().getTime() - 31 * dayTime), end: new Date(new Date().getTime())};
  }, 100000);
  const fieldsMapper = new FieldsMapper(amazonFieldsLegacyToAPI);

  beforeEach(async () => {
    account = await auth.getAccountByData(account);
    client = new AmazonAPIClient(account);
    configSb = {type: 'performance_adGroups', profile_id: '4289742939489411', campaignType: 'sb'};
    configSd = {type: 'performance_adGroups', profile_id: '4289742939489411', campaignType: 'sd', tactic: 'T00020'};
    configSp = {type: 'campaigns', profile_id: '4289742939489411', campaignType: 'sp'};
  });

  it('should get adGroup sb report', async () => {
    configSb.type = 'adGroups';
    const adgroup = await client.adGroupsAndCampaigns(configSb, 'adGroups');

    expect(adgroup.data).toBeDefined();
  }, 500000);

  it('should get adGroup sd report', async () => {
    configSd.type = 'adGroups';
    const adgroup = await client.adGroupsAndCampaigns(configSd, 'adGroups');

    expect(adgroup.data).toBeDefined();
  }, 500000);

  fit('should get adGroup sp report', async () => {
    configSp.type = 'adGroups';
    const adgroup = await client.adGroupsAndCampaigns(configSp, 'adGroups');
    console.log(adgroup);
    expect(adgroup.data).toBeDefined();
  }, 500000);

  it('should get campaigns sb report', async () => {
    configSb.type = 'campaigns';
    const campaigns = await client.adGroupsAndCampaigns(configSb, 'campaigns');

    expect(campaigns.data).toBeDefined();
  }, 500000);

  it('should get campaigns sd report', async () => {
    configSd.type = 'campaigns';
    const campaigns = await client.adGroupsAndCampaigns(configSd, 'campaigns');

    expect(campaigns.data).toBeDefined();
  }, 500000);

  it('should get campaigns sp report', async () => {
    configSp.type = 'campaigns';
    const campaigns = await client.adGroupsAndCampaigns(configSp, 'campaigns');

    expect(campaigns.data).toBeDefined();
  }, 500000);

  it('should request generation of performance sp AD-GROUPS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_adGroups'] as string[];
    const metrics = (amazonAdsMetrics['sp'] as string[]).concat(additionalMetrics);
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['adGroup', 'campaign'];
    const reportTypeId = 'spCampaigns';
    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'adGroups',
      configSp.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sb AD-GROUPS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_adGroups'] as string[];
    const columns = (amazonAdsMetrics['sb'] as string[]).concat(additionalMetrics);
    let body: any = {};
    body['creativeType'] = 'all';
    body = buildV2Body(body, columns, dateRange.end);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSb.campaignType,
      'adGroups',
      configSb.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation performance sd AD-GROUPS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_adGroups'] as string[];
    const columns = (amazonAdsMetrics['sd'] as string[]).concat(additionalMetrics);
    let body: any = {};
    body['tactic'] = configSd.tactic;
    body = buildV2Body(body, columns, dateRange.end);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSd.campaignType,
      'adGroups',
      configSd.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation performance sb ADS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_ads'] as string[];
    const columns = (amazonAdsMetrics['sb'] as string[]).concat(additionalMetrics);
    let body: any = {};
    body['creativeType'] = 'all';
    body = buildV2Body(body, columns, dateRange.end);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSb.campaignType,
      'ads',
      configSb.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp ASINS', async () => {
    const metrics = amazonAdsAsinsReportMetrics['sp'] as string[];
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['asin'];
    const reportTypeId = 'spPurchasedProduct';
    const filters = [
      {
        field: 'keywordType',
        values: ['BROAD', 'PHRASE', 'EXACT'],
      },
    ];

    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);

    const performanceAsins = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'asins',
      configSp.profile_id
    );

    expect(performanceAsins.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of sd performance ASIN', async () => {
    const columns = amazonAdsAsinsReportMetrics['sd'] as string[];

    let body: any = {};
    body['tactic'] = configSd.tactic;
    body = buildV2Body(body, columns, dateRange.end);

    const performanceAsins = await client.generatePerformanceReports(
      body,
      configSd.campaignType,
      'asins',
      configSd.profile_id
    );

    expect(performanceAsins.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp CAMPAIGN', async () => {
    const metrics = amazonAdsMetrics['sp'] as string[];
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['campaign'];
    const reportTypeId = 'spCampaigns';

    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'campaigns',
      configSp.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sb CAMPAIGN', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_campaigns'] as string[];
    const columns = (amazonAdsMetrics['sb'] as string[]).concat(additionalMetrics);
    let body: any = {};
    body['creativeType'] = 'all';
    body = buildV2Body(body, columns, dateRange.end);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSb.campaignType,
      'campaigns',
      configSb.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sd CAMPAIGN', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_campaigns'] as string[];
    const columns = (amazonAdsMetrics['sd'] as string[]).concat(additionalMetrics);
    let body: any = {};
    body['tactic'] = configSd.tactic;
    body = buildV2Body(body, columns, dateRange.end);

    const performanceCampaigns = await client.generatePerformanceReports(
      body,
      configSd.campaignType,
      'campaigns',
      configSd.profile_id
    );

    expect(performanceCampaigns.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp KEYWORDS', async () => {
    const metrics = amazonAdsMetrics['sp'] as string[];
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['searchTerm'];
    const reportTypeId = 'spSearchTerm';
    const filters = [
      {
        field: 'keywordType',
        values: ['BROAD', 'PHRASE', 'EXACT'],
      },
    ];

    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);

    const performanceKeywords = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'keywords',
      configSp.profile_id
    );

    expect(performanceKeywords.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sb KEYWORDS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_keywords'] as string[];
    let body: any = {};
    body['creativeType'] = 'all';
    body['segment'] = 'query';
    const columns = [
      'campaignId',
      'clicks',
      'cost',
      'impressions',
      'attributedConversions14d',
      'attributedSales14d',
    ].concat(amazonAdsSBVideoMetrics, additionalMetrics);
    body = buildV2Body(body, columns, dateRange.end);

    const performanceKeywords = await client.generatePerformanceReports(
      body,
      configSb.campaignType,
      'keywords',
      configSb.profile_id
    );

    expect(performanceKeywords.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp PLACEMENT', async () => {
    const metrics = amazonAdsMetrics['sp'] as string[];
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['campaign', 'campaignPlacement'];
    const reportTypeId = 'spCampaigns';
    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange);

    const performancePlacement = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'campaigns',
      configSp.profile_id
    );

    expect(performancePlacement.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sb PLACEMENT', async () => {
    const columns = amazonAdsMetrics['sb'] as string[];
    let body: any = {};
    body['creativeType'] = 'all';
    body['segment'] = 'placement';
    body = buildV2Body(body, columns, dateRange.end);

    const performancePlacement = await client.generatePerformanceReports(
      body,
      configSb.campaignType,
      'campaigns',
      configSb.profile_id
    );

    expect(performancePlacement.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp PRODUCT-ADS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_productAds'] as string[];
    const metrics = (amazonAdsMetrics['sp'] as string[]).concat(additionalMetrics);
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['advertiser'];
    const reportTypeId = 'spAdvertisedProduct';
    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange);

    const performanceProductAds = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'productAds',
      configSp.profile_id
    );

    expect(performanceProductAds.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sd PRODUCT-ADS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_productAds'] as string[];
    const columns = (amazonAdsMetrics['sd'] as string[]).concat(additionalMetrics);
    if (profiles.type === 'seller') {
      columns.push('sku'); // sku field supported only for sellers (not for vendors)
    }
    let body: any = {};
    body['tactic'] = configSd.tactic;
    body = buildV2Body(body, columns, dateRange.end);

    const performanceProductAds = await client.generatePerformanceReports(
      body,
      configSd.campaignType,
      'productAds',
      configSd.profile_id
    );

    expect(performanceProductAds.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should request generation of performance sp TARGETS', async () => {
    const additionalMetrics = amazonAdsReportAdditionalMetrics['performance_targets'] as string[];
    const metrics = (amazonAdsMetrics['sp'] as string[]).concat(additionalMetrics);
    const columns = fieldsMapper.translate(metrics);
    const groupBy = ['searchTerm'];
    const reportTypeId = 'spSearchTerm';
    const filters = [
      {
        field: 'keywordType',
        values: ['TARGETING_EXPRESSION', 'TARGETING_EXPRESSION_PREDEFINED'],
      },
    ];
    const body = buildV3Body(columns, reportTypeId, groupBy, dateRange, filters);

    const performanceTargets = await client.generatePerformanceReports(
      body,
      configSp.campaignType,
      'targets',
      configSp.profile_id
    );

    expect(performanceTargets.extras[0]).toBeInstanceOf(AsyncComplexResponse);
  });

  it('should get account information', async () => {
    const me = await client.me();
    const res = me.data;

    expect(res.user_id).toEqual('amzn1.account.AHCTG73G2FNJFR46SKGHUGKLSBKQ');
    expect(res.name).toEqual('Amichay Miara');
    expect(res.email).toEqual('amichay.miara@powermyanalytics.com');
  }, 10000);

  it('should get the correct profiles', async () => {
    const profiles = await client.profiles();

    expect(profiles[0].id).toEqual('4289742939489411');
    expect(profiles[0].name).toEqual('GreekInternetMarket');
    expect(profiles[0].type).toEqual('seller');
    expect(profiles[0].currency).toEqual('CAD');
    expect(profiles[0].marketplaceId).toEqual('A2EUQ1WTGCTBG2');
    expect(profiles[0].timezone).toEqual('America/Los_Angeles');
  }, 10000);
});
