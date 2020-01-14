import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {AccountsService} from '../../services/accounts.service';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';
import {dayTime} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import * as moment from 'moment-timezone';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import fetch from 'node-fetch';
import * as url from "url";
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {LinkedInAdsCampaignType} from './linkedin.config';

type LinkedInAdsType =
  'company'
  | 'account'
  | 'share'
  | 'campaign'
  | 'creative'
  | 'campaign_group'
  | 'conversion'
  | 'serving_location'
  | 'card_index'
  | 'member_company_size'
  | 'member_industry'
  | 'member_seniority'
  | 'member_job_title'
  | 'member_job_function'
  | 'member_country'
  | 'member_region'
  | 'member_company'
  | 'member_company_size_campaigns'
  | 'member_industry_campaigns'
  | 'member_seniority_campaigns'
  | 'member_job_title_campaigns'
  | 'member_job_function_campaigns'
  | 'member_country_campaigns'
  | 'member_region_campaigns'
  | 'member_company_campaigns';
const linkedInAdsTypes: LinkedInAdsType[] = ['company', 'account', 'share', 'campaign', 'creative', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company'];
const linkedInAdsByCampaignTypes: LinkedInAdsType[] = ['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns'];

interface LinkedInAdsReportDataConfig extends ReportDataConfig {
  type: LinkedInAdsType;
  account_urn: string;
}

export interface LinkedInAdsCampaign {
  name: string,
  urn: string
}

export interface LinkedInAdsSubAccount {
  id: number,
  name: string,
  urn: string,
  campaigns?: LinkedInAdsCampaign[]
}

export class LinkedInAdsConnector extends DataConnector<LinkedInAccount, LinkedInOAuthProvider, LinkedInAdsReportDataConfig> {
  title = 'LinkedIn Ads';

  configMainKey = 'account_urn';

  useRequestedConfig = false; // TODO - Amit

  tablesPriority = ['campaign', 'creative', 'account', 'company', 'share', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company']; // Non-Demographic tables first
  dontFetch = new Set(['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns']);

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content'],
    keyword: ['utm_term'],
    adDestinationUrl: ['destination_url'],
    adCost: ['costInLocalCurrency'],
    adClicks: ['clicks'],
    impressions: ['impressions']
  };

  dataStudioConfigs = [{
    appsScriptId: '1FaLQVxKGHGR_PJPbH6CRGezOfSnbbBr0pkPmvbfpZrgcZk3Iskkub0jL',
    deploymentId: 'AKfycbxi_wYFELWtVU0TyHS8CC7QIuaH1dcUSWgvueG5gctkvd7QcjhKttI',
    templateId: '184YFGUsG0j8-Q_kJSpjQmpr93OWuTN9V'
  }];

  reportTypes: LinkedInAdsType[] = linkedInAdsTypes.concat(linkedInAdsByCampaignTypes);

  constructor() {
    super('linkedin_ads', new LinkedInOAuthProvider());
  }

  //returns array of all accounts campaigns and that have ACTIVE status
  async campaigns(token: Token, accounts: Array<LinkedInAdsSubAccount>): Promise<Dictionary<LinkedInAdsCampaign[]>> {
    const accountsParams: any = {}; // build request accounts params
    accounts.forEach((a, index) => {
      accountsParams[`search.account.values[${index}]`] = a.urn;
    });

    const campaigns = await this.provider.requestSync('/v2/adCampaignsV2', token, 'campaigns', {
      q: 'search',
      'search.status.values[0]': 'ACTIVE',
      ...accountsParams
    });

    const campaignByAccount: Dictionary<[{ urn: string, name: string }]> = {};
    campaigns.forEach(campaign => {
      if (campaignByAccount[campaign.account]) {
        campaignByAccount[campaign.account].push({urn: `urn:li:sponsoredCampaign:${campaign.id}`, name: campaign.name})
      } else {
        campaignByAccount[campaign.account] = [{urn: `urn:li:sponsoredCampaign:${campaign.id}`, name: campaign.name}]
      }
    });

    return campaignByAccount;
  }

  //returns array of accounts URN's and names that have ACTIVE status
  async accounts(token: Token): Promise<LinkedInAdsSubAccount[]> {
    const accounts = await this.provider.requestSync('/v2/adAccountsV2', token, 'accounts', {
      q: 'search',
      'search.status.values[0]': 'ACTIVE'
    });
    const reducedAccounts = accounts.map(a => {
      return {
        urn: `urn:li:sponsoredAccount:${a.id}`,
        id: a.id,
        name: a.name
      }
    });

    const campaigns = await this.campaigns(token, reducedAccounts);

    return reducedAccounts.map(a => ({...a, campaigns: campaigns[a.urn] || null}))
  }

  async accountConfig(account: LinkedInAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await AccountsService.update(this.provider.id(account), {accounts});

    return [{
      type: 'SELECT_SINGLE',
      name: 'account_urn',
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map(a => ({label: a.name + ' (' + a.id + ')', value: a.urn}))
    }]
  }

  dateFormat(date: Date, name: string) {
    return {
      ['dateRange.' + name + '.day']: date.getDate(),
      ['dateRange.' + name + '.month']: date.getMonth() + 1,
      ['dateRange.' + name + '.year']: date.getFullYear()
    };
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, useStringParams: boolean = false): Promise<any> {
    const reqUrl = this.provider.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    const headers = {'authorization': 'Bearer ' + token.access_token};

    console.info('requesting LinkedIn Ads', reqUrl, token.access_token, type, otherParams, headers);

    const res = await fetch(reqUrl, {headers});
    const json = await res.json();

    if (json.status === 400 && json.message === 'The request returns too much data. Try reducing the amount of data returned by requesting fewer metrics, or by batching with a smaller date range or number of search entities.') {
      const dateRange: DateRange = {
        start: new Date(otherParams['dateRange.start.year'], otherParams['dateRange.start.month'] - 1, otherParams['dateRange.start.day']),
        end: new Date(otherParams['dateRange.end.year'], otherParams['dateRange.end.month'] - 1, otherParams['dateRange.end.day'])
      };

      let reports;
      if (dateRange.start && dateRange.end && canSplitDateRange(dateRange)) {
        const dateRanges = equallySplitDateRange(dateRange);

        console.info('Data limit reached. Splitting request by date', dateRanges);

        reports = await Promise.all(dateRanges.map(({start, end}) =>
          this.request(path, token.access_token, type, {
            ...otherParams,
            ...this.dateFormat(start, 'start'),
            ...this.dateFormat(end, 'end'),
          })));

        return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
      } else { // narrowing by campaignType
        console.log('in narrowing');
        reports = await Promise.all(LinkedInAdsCampaignType.map(async t => {
          return await this.request(path, token.access_token, type, {
            ...otherParams,
            campaignType: t
          })
        }));

        return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
      }
    }

    if (res.status !== 200) {
      console.error('Failing request', reqUrl, token.access_token, type, otherParams, headers);
      if (json.status === 401) {
        throw new AuthorizationError(json.message);
      }
      throw new Error('Error ' + res.status + ': ' + json.message);
    }

    return json;
  }

  utmApdate(datum: any, destinationUrl: string) {
    datum.destination_url = destinationUrl;
    // destinationUrl not always contains utm data.
    if (destinationUrl) {
      const params = new url.URLSearchParams(url.parse(destinationUrl).query || undefined);
      datum.utm_source = params.get('utm_source') || null;
      datum.utm_medium = params.get('utm_medium') || null;
      datum.utm_campaign = params.get('utm_campaign') || null;
      datum.utm_term = params.get('utm_term') || null;
      datum.utm_content = params.get('utm_content') || null;
    }
  }

  async reportData(account: LinkedInAccount, dateRange: DateRange, config: LinkedInAdsReportDataConfig): Promise<DataResponse> {
    if (!account.myBusinessAccounts) {
      throw new BadRequestError('Account has no Google My Business accounts');
    }

    const myBusinessAccount = account.myBusinessAccounts.find(a => a.id === config.accountId);
    if (!myBusinessAccount || !myBusinessAccount.locations) {
      throw new BadRequestError('Your connected account has no locations to report on');
    }
    const locations = myBusinessAccount.locations;


    let report;

    switch (config.type) {
      case 'locations':
        report = await this.accountLocations(config.accountId, account.token);

        const reportsData = report.map(datum => ({
          location_id: datum.name,
          location_name: datum.locationName,
          storeCode: datum.storeCode || null,
          isDisabled: datum.locationState.isDisabled || null,
          primaryCategory: datum.primaryCategory,
          websiteUrl: datum.websiteUrl,
          urls: datum.metadata,
          locationState: datum.locationState,
          description: datum.profile ? datum.profile.description : null
        }));

        return new DataResponse(reportsData);

      case 'insights':
        // no data 4 days from today. enforced tasker to not ask for them
        const latest = new Date(Date.now() - 4 * dayTime);
        if (!config.fields && dateRange.end > latest) { // shift dates window
          const diff = moment(new Date(dateRange.end)).diff(moment(new Date(latest)), 'days') + 1;
          dateRange.start = new Date(dateRange.start.getTime() - diff * dayTime);
          dateRange.end = latest;
        }
        // report Maximum start time is 18 months from today
        const earliest = new Date(Date.now() - 30 * 18 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.start > dateRange.end) {
          return new DataResponse([])
        }

        // 10 locations per request
        const insightsReports = await Promise.all(chunkArray(locations, 10).map(async locationsChunk => {
          const body: any = {
            locationNames: locationsChunk,
            basicRequest: {
              metricRequests: [
                {
                  metric: 'ALL',
                  options: ['AGGREGATED_DAILY']
                }
              ],
              timeRange: {
                startTime: dateRange.start,
                endTime: dateRange.end
              }
            }
          };
          const insights = await this.client.request(config.accountId + '/locations:reportInsights', account.token, body, 'POST');

          if (!('locationMetrics' in insights)) {
            return []
          }

          return insights.locationMetrics;
        }));

        report = insightsReports.map(r => r.map(this.buildLocationMetrics.bind(this)))
          .reduce((a: any[], b: any[]) => a.concat(b), [])
          .reduce((a: any[], b: any[]) => a.concat(b), [])
          .map((datum: any) => ({
            ...datum,
            searchByType: JSON.stringify({
              'Direct Searches': datum.QUERIES_DIRECT || 0,
              'Discovery Searches': datum.QUERIES_INDIRECT || 0,
              'Branded Searches': datum.QUERIES_CHAIN || 0
            }),
            customerAction: JSON.stringify({
              'Actions: Website': datum.ACTIONS_WEBSITE || 0,
              'Actions: Phone': datum.ACTIONS_PHONE || 0,
              'Actions: Driving Directions': datum.ACTIONS_DRIVING_DIRECTIONS || 0
            }),
            listingSource: JSON.stringify({
              'Views: Maps': datum.VIEWS_MAPS || 0,
              'Views: Search': datum.VIEWS_SEARCH || 0
            })
          }));

        return new DataResponse(report);
      case 'reviews':
        const promises = locations.map(location =>
          // request and add the location info to the response
          this.client.request(location + '/reviews', account.token).then(r => ({...r, location})));
        // only reports with r.reviews (assert {} empty reports)
        const reviewsReports = (await Promise.all(promises)).filter((r: any) => r.reviews);

        report = reviewsReports.map((r: any) => r.reviews.filter(Boolean).map((datum: any) => {
          datum.location_id = r.location; // for join
          datum.date = new Date(datum.createTime).toISOString().substr(0, 10);

          return datum;
        })).reduce((a, b) => a.concat(b), []);

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: LinkedInAccount): Promise<Dictionary<any[]>> {
    const accounts = account.accounts || [];

    const configs = accounts.map(a => ({account_urn: a.urn}));
    const configsCampaigns = accounts.map(a => {
      if (a.campaigns) {
        return a.campaigns.map(c => ({account_urn: a.urn, campaign_urn: c.urn}));
      } else {
        return [];
      }
    }).reduce((a, b) => a.concat(b), []);

    const tasks: Dictionary<Omit<LinkedInAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    linkedInAdsTypes.forEach(t => tasks[t] = configs);
    linkedInAdsByCampaignTypes.forEach(t => tasks[t] = configsCampaigns);

    return tasks;
  }
}
