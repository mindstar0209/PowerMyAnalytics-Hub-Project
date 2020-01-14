import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {AccountsService} from '../../services/accounts.service';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {BadRequestError} from '../../utils/errors/errors';
import {dayTime} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import * as moment from 'moment-timezone';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';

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
  company_urn: string;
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

  // Arrange report by days (not by metrics)
  buildLocationMetrics(locationMetrics: any): any[] {
    // start with empty dates object
    const dates: any = {};
    // forEach metric
    locationMetrics.metricValues.forEach(({metric, dimensionalValues}: any) => {
      if (!metric) {
        return;
      }
      // forEach date
      dimensionalValues.forEach(({timeDimension, value}: any) => {
        const date = timeDimension.timeRange.startTime.substr(0, 10);
        // add new date if not exist
        if (!(date in dates)) {
          dates[date] = {
            location_id: locationMetrics.locationName,
            date
          };
        }
        // add the metric value to the date
        dates[date][metric] = value;
      });
    });

    return Object.keys(dates).map(d => dates[d]);
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: LinkedInCompaniesReportDataConfig): Promise<DataResponse> {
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

  async queries(account: GoogleAccount): Promise<{ [key: string]: { accountId: string }[] }> {
    const accounts = account.myBusinessAccounts;
    if (!accounts) {
      return {};
    }

    const configs = accounts.map(a => ({accountId: a.id}));

    const tasks: Dictionary<Omit<LinkedInCompaniesReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
