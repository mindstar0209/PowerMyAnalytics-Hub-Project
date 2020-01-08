import {ProfileObj} from '../../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
import {ConfigItem} from '../../helpers/group-configs';
import {Yahoo} from './yahoo';
import {AsyncDataResponse} from '../../helpers/async';
import {subsetFields} from '../../helpers/subset-fields';
import * as url from 'url';
import {chunkArray} from '../../helpers/chunk-array/chunk-array';
import {splitDateRange} from '../../helpers/split-date-range/split-date-range';
import {TryAgainSoonError} from '../../helpers/errors';

const YahooGeminiTypes = ['performance', 'carousel_ad_engagement', 'site_performance', 'audience_segment', 'keyword_performance', 'search_performance', 'conversions', 'domain_performance']; // 'dynamic_product_ads', 'click_to_call'

// if JOIN option in DataStudio -> ask less dimension fields
const reportTypes = {
  performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source', 'Max Bid'],
  // TODO in .json : CTR
  slot_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Card ID', 'Card Position', 'Asset Title', 'Asset Status', 'Impressions', 'Clicks', 'Post Click Conversions', 'Pricing Type', 'Source'],
  site_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Booking Country', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'External Site Name', 'Device Type', 'Impressions', 'Clicks', 'Conversions', 'Post Impression Conversions', 'Post Click Conversions', 'Spend'],
  user_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Source', 'Device Type', 'Age', 'Gender', 'City', 'State', 'Country', 'City WOEID', 'DMA WOEID', 'Impressions', 'Clicks', 'Conversions', 'Spend'],
  // TODO in .json : CTR, Average CPC, Average CPM
  keyword_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Landing URL', 'Ad Display URL', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source', 'Max Bid'],
  search_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Ad ID', 'Ad Title', 'Ad Description', 'Ad Status', 'Ad Format', 'Ad SponsoredBy', 'Ad Image URL', 'Ad Display URL', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Destination URL', 'Search Term', 'Delivered Match Type', 'Device', 'Post Impression Conversions', 'Post Click Conversions', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Price Type', 'Source', 'Max Bid'],
  // call_extension_stats - run lot of time, no data, if costumer will want - then uncomment.
  // call_extension_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Booking Country', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Caller Name', 'Caller Area Code', 'Caller Number', 'Call Start Time', 'Call End Time', 'Call Status', 'Call Duration'],
  // TODO in .json : CTR, Average CPC, Average CPM
  conversion_rules_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Rule ID', 'Rule Name', 'Category Name', 'Conversion Device', 'Keyword ID', 'Keyword Value', 'Keyword Match Type', 'Keyword Status', 'Price Type', 'Source', 'Post View Conversions', 'Post Click Conversions', 'Conversion Value', 'Conversions'],
  domain_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Device Type', 'Top Domain', 'Full Domain', 'Package Name', 'Fact Conversion Counting', 'Impressions', 'Clicks', 'Conversions', 'Post Impression Conversions', 'Post Click Conversions', 'Spend'],
  // TODO in .json : CTR, Average CPC, Average CPM
  // product_ad_performance_stats - run lot of time, no data, if costumer will want - then uncomment.
  // product_ad_performance_stats: ['Day', 'Advertiser ID', 'Advertiser Name', 'Advertiser Timezone', 'Advertiser Currency', 'Campaign ID', 'Campaign Name', 'Campaign Start Date', 'Campaign End Date', 'Campaign Status', 'Campaign Objective', 'Budget', 'Budget Type', 'Ad Group ID', 'Ad Group Name', 'Ad Group Status', 'Product Ad ID', 'Product Ad Title', 'Product Ad Description', 'Product Ad Status', 'Image URL', 'Landing URL', 'Impressions', 'Clicks', 'Conversions', 'Spend', 'Pricing Type', 'Source'],
};

const reportTypesRequiredFields = {
  performance_stats: ['Day', 'Advertiser ID'],
  slot_performance_stats: ['Day', 'Advertiser ID'],
  site_performance_stats: ['Day', 'Advertiser ID'],
  user_stats: ['Day', 'Advertiser ID'],
  keyword_stats: ['Day', 'Advertiser ID'],
  search_stats: ['Day', 'Advertiser ID'],
  // call_extension_stats: ['Day', 'Advertiser ID'],
  conversion_rules_stats: ['Day', 'Advertiser ID'],
  domain_performance_stats: ['Day', 'Advertiser ID'],
  // product_ad_performance_stats: ['Day', 'Advertiser ID'],
};

export class YahooGemini extends Yahoo {
  title = 'Yahoo Gemini';
  configMainKey = 'account_id';

  dateColumn = 'Day';

  tablesPriority = ['performance'];

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['Campaign_Name'],
    // adwordsCampaignID: ['Campaign_ID'],
    adContent: ['Ad_Group_Name'],
    // adwordsAdGroupID: ['Ad_Group_ID'],
    // adwordsCriteriaID: ['Ad_ID'],
    keyword: ['Keyword_Value'],
    adMatchedQuery: ['Search_Term'],
    adDestinationUrl: ['Destination_URL'],
    adCost: ['Spend'],
    adClicks: ['Clicks'],
    impressions: ['Impressions']
  };

  appsScriptIds = ['1mb6p3lggFQJObrhEYlomdvH57_G-azdRgoA3asDhd6yVZ_juDKqtF3xw'];

  constructor(ref, zoho: ZohoSubscriptionManager, service = 'gemini') {
    super(ref, zoho, service);
  }

  async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
    const advertisers = await this.advertisers(token.token.access_token);
    await this.accountRef(userKey, accountId).child('advertisers').set(advertisers);
    return [{
      type: 'SELECT_SINGLE',
      name: 'account_id',
      displayName: 'Advertiser',
      helpText: 'Select the Advertiser you want to report on',
      options: advertisers.map(a => ({label: a.advertiserName + ' (' + a.id + ')', value: String(a.id)}))
    }]
  }

  async advertisers(access_token: string) {
    return (await this.request('/v3/rest/advertiser/', access_token, 'advertisers', 'GET')).response.filter(a => a.status === 'ACTIVE');
  }

  buildData(content, dateRange: { start, end }) {
    const fields = content.fields.map(f => f.fieldName);

    const report = content.rows.map(row => {
      const data = {};
      row.forEach((datum, index) => data[fields[index]] = datum);
      return data;
    });

    // if need to calculate utm
    const dUrlPath = fields.find(e => e === 'Destination_URL' || e === 'Ad_Landing_URL' || e === 'Landing_URL');
    if (dUrlPath) {
      report.forEach(datum => {
        const destination_url = datum[dUrlPath];
        const utm: any = {};
        // destination_url not always contains utm data. utm_source is required
        if (destination_url.indexOf('utm_source') > -1) {
          const params = new url.URLSearchParams(url.parse(destination_url).query);
          utm.source = params.get('utm_source');
          utm.medium = params.get('utm_medium');
          utm.campaign = params.get('utm_campaign');
          utm.content = params.get('utm_content');
          utm.term = params.get('utm_term');
        }

        datum.utm = utm;
      });
    }

    // generate null rows for dates that not in the report
    const dates = splitDateRange(dateRange.start, dateRange.end, 1).map(d => d.start.toISOString().substr(0, 10));
    const reportDates = new Set(report.map(datum => datum.Day));

    dates.forEach(date => {
      if (!reportDates.has(date)) {
        report.push({Day: date})
      }
    });

    return report;
  }

  async asyncReportStatus(userKey: string, accountId: string, config: any, reportInfo: { jobId: string, advertiserId: string }) {
    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token.access_token;

    const reportStatus = (await this.request(`/v2/rest/reports/custom/${reportInfo.jobId}`, accessToken, 'reportStatus', 'GET', null, {
      advertiserId: reportInfo.advertiserId
    })).response;

    if (reportStatus.status === 'completed') {
      return reportStatus;
    }
    if (reportStatus.status === 'submitted') {
      throw new TryAgainSoonError(reportStatus.jobResponse);
    }
    if (reportStatus.status === 'failed') {
      throw new Error(reportStatus.jobResponse);
    }

    console.log('job status', reportStatus.status);
    return false;
  }

  async asyncReportData(userKey: string, accountId: string, config: any, reportInfo: any, dateRange: any) {
    const content = await fetch(reportInfo.jobResponse);
    console.info('done downloading');

    const report = await content.json();

    return this.buildData(report, dateRange);
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: { type: string, account_id: string | string[], fields?: string[] }): Promise<any> {
    console.info('liveData', userKey, accountId, dateRange, config);

    const reportTypeName = {
      performance: 'performance_stats',
      carousel_ad_engagement: 'slot_performance_stats',
      site_performance: 'site_performance_stats',
      audience_segment: 'user_stats',
      keyword_performance: 'keyword_stats',
      search_performance: 'search_stats',
      // click_to_call: 'call_extension_stats',
      conversions: 'conversion_rules_stats',
      domain_performance: 'domain_performance_stats',
      // dynamic_product_ads: 'product_ad_performance_stats',
    };

    if (!(config.type in reportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token.access_token;

    // support report of multiple advertisers_ids but queries sent only one
    if (!Array.isArray(config.account_id)) {
      config.account_id = [config.account_id];
    }

    // gemini fields replace '_' to space, for subsetFields
    let fields = [];
    if (config.fields) {
      fields = config.fields.map(f => f.replace(/_/g, ' '));
    }

    const dayTime = 1000 * 60 * 60 * 24;
    const today = new Date();

    // report Maximum start time is 400 days from today ("Retention is set to 400 days for all the daily data")
    const earliest = new Date(today.getTime() - 400 * dayTime);
    if (dateRange.start < earliest) {
      dateRange.start = earliest;
    }
    if (dateRange.start > dateRange.end) {
      return []
    }
    const start = dateRange.start.toISOString().substr(0, 10);
    const end = dateRange.end.toISOString().substr(0, 10);

    const jobs = [];

    // 1000 accounts per report
    await Promise.all(chunkArray(config.account_id, 1000).map(async reportEntitiesChunk => {
      const body = {
        'cube': reportTypeName[config.type],
        'fields': subsetFields(reportTypes[reportTypeName[config.type]], fields, reportTypesRequiredFields[reportTypeName[config.type]]).map(f => {
          if (f.indexOf(' ') !== -1) {
            return {
              field: f,
              alias: f.replace(/ /g, '_')
            }
          } else {
            return {field: f}
          }
        }),
        'filters': [
          {
            'field': 'Advertiser ID',
            'operator': 'IN',
            'values': reportEntitiesChunk
          },
          {
            'field': 'Day',
            'operator': 'between',
            'from': start,
            'to': end
          }
        ]
      };

      const job = (await this.request('/v2/rest/reports/custom', accessToken, 'report', 'POST', body, {reportFormat: 'json'})).response;

      // advertiserId must be the first in the chunk, for sending in asyncReportStatus
      jobs.push({jobId: job.jobId, advertiserId: reportEntitiesChunk[0]});
    }));

    return new AsyncDataResponse(jobs);

  }

  queries(profile: ProfileObj) {
    const advertisers = profile.advertisers;
    if (!advertisers) {
      return {};
    }

    const configs = advertisers.map(a => ({account_id: a.id}));

    const reports = {};
    YahooGeminiTypes.forEach(t => reports[t] = configs);

    return reports;
  }
}
