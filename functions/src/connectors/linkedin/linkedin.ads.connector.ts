import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AuthorizationError, UnrecoverableError} from '../../utils/errors/errors';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import fetch from 'node-fetch';
import * as url from 'url';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {LinkedInAdsCampaignType, LinkedInAdsCompanySizeMap} from './linkedin.config';
import * as util from 'util';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {AccountsService} from '../../services/accounts.service';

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
  | 'member_company_campaigns'
  | 'campaigns_dimensions'
  | 'campaigngroups_dimensions';
const linkedInAdsTypes: LinkedInAdsType[] = ['company', 'account', 'share', 'campaign', 'creative', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company', 'campaigns_dimensions', 'campaigngroups_dimensions'];
const linkedInAdsByCampaignTypes: LinkedInAdsType[] = ['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns'];

export interface LinkedInAdsReportDataConfig extends ReportDataConfig {
  type: LinkedInAdsType;
  account_urn: string;
  campaign_urn?: string;
}

export interface LinkedInAdsCampaign {
  name: string,
  urn: string
}

export interface LinkedInAdsSubAccount {
  id: number,
  name: string,
  urn: string,
  campaigns?: LinkedInAdsCampaign[],
  currency: string
}

export class LinkedInAdsConnector extends DataConnector<LinkedInAccount, LinkedInOAuthProvider, LinkedInAdsReportDataConfig> {
  title = 'LinkedIn Ads';

  configMainKey = 'account_urn';

  isCurrencySupported = true; // TODO schema, currency is in the account level

  useRequestedConfig = false; // TODO - Amit

  tablesPriority = ['campaign', 'creative', 'account', 'company', 'share', 'campaign_group', 'conversion', 'serving_location', 'card_index', 'member_company_size', 'member_industry', 'member_seniority', 'member_job_title', 'member_job_function', 'member_country', 'member_region', 'member_company']; // Non-Demographic tables first
  dontFetch = new Set<LinkedInAdsType>(['member_company_size_campaigns', 'member_industry_campaigns', 'member_seniority_campaigns', 'member_job_title_campaigns', 'member_job_function_campaigns', 'member_country_campaigns', 'member_region_campaigns', 'member_company_campaigns']);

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

  dataStudioConfig = {
    appsScriptId: '1FaLQVxKGHGR_PJPbH6CRGezOfSnbbBr0pkPmvbfpZrgcZk3Iskkub0jL',
    deploymentId: 'AKfycbxi_wYFELWtVU0TyHS8CC7QIuaH1dcUSWgvueG5gctkvd7QcjhKttI',
    templateId: '184YFGUsG0j8-Q_kJSpjQmpr93OWuTN9V'
  };

  reportTypes: LinkedInAdsType[] = linkedInAdsTypes.concat(linkedInAdsByCampaignTypes);

  constructor() {
    super('linkedin_ads', new LinkedInOAuthProvider());
  }

  async campaigngroups(token: Token, account_urn: string, status?: 'ACTIVE' | 'ARCHIVED' | 'CANCELED' | 'DRAFT' | 'PAUSED'): Promise<any[]> {
    const searchParams: any = {};
    searchParams[`search.account.values[0]`] = account_urn;
    if (status) { // if status not defined - fetch them all
      searchParams['search.status.values[0]'] = status;
    }

    const campaigngroups = await this.provider.requestSync('/v2/adCampaignGroupsV2', token, 'campaigngroups', {
      q: 'search',
      ...searchParams
    });

    return campaigngroups.map(campaigngroup => ({urn: `urn:li:sponsoredCampaignGroup:${campaigngroup.id}`, ...campaigngroup}));
  }

  async campaigns(token: Token, account_urn: string, status?: 'ACTIVE' | 'PAUSED' | 'ARCHIVED' | 'COMPLETED' | 'CANCELED' | 'DRAFT'): Promise<any[]> {
    const searchParams: any = {};
    searchParams[`search.account.values[0]`] = account_urn;
    if (status) { // if status not defined - fetch them all
      searchParams['search.status.values[0]'] = status;
    }

    const campaigns = await this.provider.requestSync('/v2/adCampaignsV2', token, 'campaigns', {
      q: 'search',
      ...searchParams
    });

    return campaigns.map(campaign => ({urn: `urn:li:sponsoredCampaign:${campaign.id}`, ...campaign}));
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
        name: a.name,
        currency: a.currency
      }
    });

    return await Promise.all(reducedAccounts.map(async account => {
      // report 'linkedInAdsByCampaignTypes': accounts campaigns that have ACTIVE status
      const campaigns = await this.campaigns(token, account.urn, 'ACTIVE');

      return {
        ...account,
        campaigns: campaigns.map(c => ({urn: c.urn, name: c.name}))
      }
    }))
  }

  private adAccountName(adAccount: LinkedInAdsSubAccount) {
    return adAccount.name + ' (' + adAccount.id + ')'
  }

  getConfigName(account: LinkedInAccount, config: any) {
    const accounts = account.accounts || [];
    const adAccount = accounts.find(a => a.urn === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: LinkedInAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await AccountsService.update(this.provider.id(account), {accounts});

    return [{
      type: 'SELECT_SINGLE',
      name: 'account_urn',
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map(a => ({label: this.adAccountName(a), value: a.urn}))
    }]
  }

  dateFormat(date: Date, name: string) {
    return {
      ['dateRange.' + name + '.day']: date.getDate(),
      ['dateRange.' + name + '.month']: date.getMonth() + 1,
      ['dateRange.' + name + '.year']: date.getFullYear()
    };
  }

  dateString(year: string, month: string, day: string) {
    // output: date as YYYY-MM-DD
    const d_day = Number(day) < 10 ? '0' + Number(day) : day;
    const d_month = Number(month) < 10 ? '0' + Number(month) : month;
    return `${year}-${d_month}-${d_day}`;
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, useStringParams: boolean = false): Promise<any> {
    const reqUrl = useStringParams ? this.provider.config.apiUrl + path : this.provider.config.apiUrl + path + '?' + this.provider.queryString(otherParams);
    const headers: any = type === 'geo' ? {
      'authorization': 'Bearer ' + token.access_token,
      'X-Restli-Protocol-Version': '2.0.0'
    } : {'authorization': 'Bearer ' + token.access_token};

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
          this.request(path, token, type, {
            ...otherParams,
            ...this.dateFormat(start, 'start'),
            ...this.dateFormat(end, 'end'),
          })));

        return {elements: reports.map(r => r.elements).reduce((a, b) => a.concat(b), [])};
      } else { // narrowing by campaignType
        console.log('in narrowing');
        reports = await Promise.all(LinkedInAdsCampaignType.map(async t => {
          return await this.request(path, token, type, {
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
    // dimensions tables
    if (config.type.indexOf('_dimensions') > -1) {
      const adAccount = (account.accounts || []).find(a => a.urn === config.account_urn);
      if (!adAccount) {
        throw new UnrecoverableError('Ad account not found')
      }

      switch (config.type) {
        case 'campaigns_dimensions':
          const campaignsReq = await this.campaigns(account.token, adAccount.urn);
          const campaigns = campaignsReq.map(c => ({
            campaign: {
              urn: c.urn,
              name: c.name,

              created_date: new Date(c.changeAuditStamps.created.time),
              lastModified_date: new Date(c.changeAuditStamps.lastModified.time),

              totalBudget: c.totalBudget,
              dailyBudget: c.dailyBudget,
              unitCost: c.unitCost,
              costType: c.costType,

              status: c.status,
              objective: c.objectiveType
            }
          }));

          return new DataResponse(campaigns);
        case 'campaigngroups_dimensions':
          const campaigngroupsReq = await this.campaigngroups(account.token, adAccount.urn);
          const campaigngroups = campaigngroupsReq.map(c => ({
            campaigngroup: {
              urn: c.urn,
              name: c.name,

              created_date: new Date(c.changeAuditStamps.created.time),
              lastModified_date: new Date(c.changeAuditStamps.lastModified.time),

              status: c.status,
            }
          }));

          return new DataResponse(campaigngroups);
      }
    }

    // reports tables
    const today = new Date();
    let earliest = null;

    let isCampaigns = false;

    const type = (config.type as any).toUpperCase();
    // data availability
    switch (type) {
      // Non-Demographic DAILY: 10 years
      case 'COMPANY':
      case 'ACCOUNT':
      case 'SHARE':
      case 'CAMPAIGN':
      case 'CREATIVE':
      case 'CAMPAIGN_GROUP':
      case 'CONVERSION':
      case 'SERVING_LOCATION':
      case 'CARD_INDEX':
        earliest = new Date(today.getTime() - 365 * 10 * dayTime);
        break;
      // Demographic DAILY: 6 month
      case 'MEMBER_COMPANY_SIZE':
      case 'MEMBER_INDUSTRY':
      case 'MEMBER_SENIORITY':
      case 'MEMBER_JOB_TITLE':
      case 'MEMBER_JOB_FUNCTION':
      case 'MEMBER_COUNTRY':
      case 'MEMBER_REGION':
      case 'MEMBER_COMPANY':
        earliest = new Date(today.getTime() - 181 * dayTime);
        break;
      // Demographic ALL Live: 2 years
      case 'MEMBER_COMPANY_SIZE_CAMPAIGNS':
      case 'MEMBER_INDUSTRY_CAMPAIGNS':
      case 'MEMBER_SENIORITY_CAMPAIGNS':
      case 'MEMBER_JOB_TITLE_CAMPAIGNS':
      case 'MEMBER_JOB_FUNCTION_CAMPAIGNS':
      case 'MEMBER_COUNTRY_CAMPAIGNS':
      case 'MEMBER_REGION_CAMPAIGNS':
      case 'MEMBER_COMPANY_CAMPAIGNS':
        isCampaigns = true;
        earliest = new Date(today.getTime() - 365 * 2 * dayTime);
        break;
    }

    if (earliest) {
      if (dateRange.start < earliest) {
        dateRange.start = earliest;
      }
      if (dateRange.start > dateRange.end) {
        return new DataResponse([]);
      }
    }

    const start = toShortISO(dateRange.start).split('-');
    const end = toShortISO(dateRange.end).split('-');

    const otherParams: any = {
      q: 'analytics',
      pivot: type,
      timeGranularity: 'DAILY',
      'dateRange.start.day': start[2],
      'dateRange.start.month': start[1],
      'dateRange.start.year': start[0],
      'dateRange.end.day': end[2],
      'dateRange.end.month': end[1],
      'dateRange.end.year': end[0],
      accounts: [config.account_urn]
    };

    // build breakdowns by campaigns params
    let campaign_name: any, typeCampaigns: string, typeCampaignsArray: string[];
    if (isCampaigns) {
      // @ts-ignore
      campaign_name = account.accounts.find(a => a.urn === config.account_urn).campaigns.find(c => c.urn === config.campaign_urn).name;
      typeCampaignsArray = type.split('_');
      typeCampaignsArray.pop();
      typeCampaigns = typeCampaignsArray.join('_');

      // otherParams change
      otherParams.pivot = typeCampaigns;
      otherParams.timeGranularity = 'ALL';
      otherParams.campaigns = [config.campaign_urn];

      typeCampaigns = typeCampaigns.toLowerCase();
    }

    let req: any, res: any, report: any[], entity, destinationUrl;
    switch (type) {
      case 'ACCOUNT':
      // **impossible** get SHARE name - not enough permissions
      case 'SHARE':
      case 'CONVERSION':
      case 'CARD_INDEX':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', otherParams);
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          delete datum.dateRange;
          delete datum.pivotValues;
          return {
            date,
            ...datum
          };
        });

        return new DataResponse(report);
      case 'SERVING_LOCATION':
      case 'MEMBER_COMPANY_SIZE':
      case 'MEMBER_COMPANY_SIZE_CAMPAIGNS':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', otherParams);
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          delete datum.dateRange;
          delete datum.pivotValues;
          datum[typeCampaigns || config.type] = type === 'MEMBER_COMPANY_SIZE_CAMPAIGNS' || 'MEMBER_COMPANY_SIZE' ? LinkedInAdsCompanySizeMap[datum.pivotValue] : datum.pivotValue;
          delete datum.pivotValue;

          return {
            date,
            ...datum
          };
        });
        break;

      case 'MEMBER_COMPANY':
      case 'MEMBER_COMPANY_CAMPAIGNS':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          projection: '(*,elements(*(*,pivotValue~(*))))'
        });
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          delete datum.dateRange;
          delete datum.pivotValues;
          datum[typeCampaigns || config.type] = datum['pivotValue~'] ? datum['pivotValue~'].localizedName : datum.pivotValue;
          delete datum['pivotValue~'];
          delete datum.pivotValue;
          if (datum['pivotValue!']) { // in case of decoration error (member_company will be the company URN
            delete datum['pivotValue!'];
          }

          return {
            date,
            ...datum
          };
        });
        break;

      case 'COMPANY':
      // error 'too much data' in MEMBER_JOB_TITLE
      case 'MEMBER_JOB_TITLE':
      case 'MEMBER_SENIORITY':
      case 'MEMBER_INDUSTRY':
      case 'MEMBER_JOB_FUNCTION':
      case 'MEMBER_JOB_TITLE_CAMPAIGNS':
      case 'MEMBER_SENIORITY_CAMPAIGNS':
      case 'MEMBER_INDUSTRY_CAMPAIGNS':
      case 'MEMBER_JOB_FUNCTION_CAMPAIGNS':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          projection: '(*,elements(*(*,pivotValue~(name))))'
        });
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          datum[typeCampaigns || config.type] = datum['pivotValue~'] ? datum['pivotValue~'].name.localized.en_US : null;
          delete datum.dateRange;
          delete datum['pivotValue~'];
          delete datum.pivotValues;

          if (datum['pivotValue!']) { // remove error field when can't find the name with the projection
            delete datum['pivotValue!'];
          }

          return {
            date,
            ...datum
          };
        });
        break;

      case 'MEMBER_COUNTRY':
      case 'MEMBER_REGION':
      case 'MEMBER_COUNTRY_CAMPAIGNS':
      case 'MEMBER_REGION_CAMPAIGNS':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          pivot: otherParams.pivot + '_V2'
        });
        res = req.elements;

        // geo resolver id to name - https://docs.microsoft.com/en-us/linkedin/shared/references/v2/standardized-data/locations/geo#supported-methods
        const geoIds = new Set<string>();
        res.forEach((datum: any) => geoIds.add(datum.pivotValue.split(':')[3]));

        const geoResolver = (await Promise.all(chunkArray([...geoIds], 150).map(async geoIdsChunk => {
          const geo = await this.request('/v2/geo?ids=' + `List(${geoIdsChunk.join(',')})`, account.token, 'geo', {}, true);
          return geo.results;
        }))).reduce((a, o) => Object.assign(a, o), {});

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);

          datum[typeCampaigns || config.type] = geoResolver[datum.pivotValue.split(':')[3]].defaultLocalizedName.value;

          delete datum.dateRange;
          delete datum.pivotValues;

          return {
            date,
            ...datum
          };
        });
        break;

      case 'CAMPAIGN':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          projection: '(*,elements(*(*,pivotValue~(name,status,unitCost,objectiveType,campaignGroup~(name)))))'
        });
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          const campaign_urn = datum.pivotValue;
          const campaignGroup_urn = datum['pivotValue~'].campaignGroup;
          const campaignGroup_name = datum['pivotValue~']['campaignGroup~'].name;
          delete datum.dateRange;
          delete datum['pivotValue~'];
          delete datum.pivotValue;
          delete datum.pivotValues;

          return {
            campaign_urn,
            campaignGroup_urn,
            campaignGroup_name,
            date,
            // pivot_name, TODO delete also pivotValue from the table
            // status,
            // bid,
            // objective,
            ...datum
          };
        });

        return new DataResponse(report);
      case 'CAMPAIGN_GROUP':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          projection: '(*,elements(*(*,pivotValue~(name))))'
        });
        res = req.elements;

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          const pivot_name = datum['pivotValue~'] ? datum['pivotValue~'].name : null;
          delete datum.dateRange;
          delete datum['pivotValue~'];
          delete datum.pivotValues;

          if (datum['pivotValue!']) { // remove error field when can't find the name with the projection
            delete datum['pivotValue!'];
          }

          return {
            date,
            pivot_name,
            ...datum
          };
        });

        return new DataResponse(report);
      // TODO handle text ads, now we have only Sponsored Content creatives. there are other types - we will fix when crash
      // now possible - **impossible** get CREATIVE name - not enough permissions. use 'pivot_data' instead
      case 'CREATIVE':
        req = await this.request('/v2/adAnalyticsV2', account.token, 'analytics', {
          ...otherParams,
          projection: '(*,elements(*(*,pivotValue~(variables(*,data(*,com.linkedin.ads.SponsoredVideoCreativeVariables(*,userGeneratedContentPost~(*)),com.linkedin.ads.SponsoredUpdateCarouselCreativeVariables(*,share~(*)),com.linkedin.ads.SponsoredUpdateCreativeVariables(*,share~(*)),com.linkedin.ads.SponsoredUpdateJobPostingCreativeVariables(*,post(*,share~(*))))),status,type,campaign~(name,unitCost,objectiveType,campaignGroup~(name))))))'
        });
        res = req.elements;

        // inMail - collect and fetch inMail creatives data - projection unsupported - 'Unsupported URN domain: li:adInMailContent'
        const ids = res.filter((a: any) => a['pivotValue~'].type === 'SPONSORED_INMAILS' || a['pivotValue~'].type === 'SPONSORED_MESSAGE')
          .map((a: any) => a['pivotValue~'].variables.data['com.linkedin.ads.SponsoredInMailCreativeVariables'].content.split(':')[3]);
        let inMail: any = null;
        if (ids.length > 0) {
          inMail = (await this.request('/v2/adInMailContentsV2', account.token, 'analytics', {
            ids
          })).results;
        }

        report = res.map((datum: any) => {
          const date = this.dateString(datum.dateRange.start.year, datum.dateRange.start.month, datum.dateRange.start.day);
          const status = datum['pivotValue~'].status;
          const campaign_urn = datum['pivotValue~'].campaign;
          campaign_name = datum['pivotValue~']['campaign~'].name;
          const objective = datum['pivotValue~']['campaign~'].objectiveType;
          // **test** maybe 'bid' is 'unitCost'
          const bid = datum['pivotValue~']['campaign~'].unitCost;
          const campaignGroup_urn = datum['pivotValue~']['campaign~'].campaignGroup;
          const campaignGroup_name = datum['pivotValue~']['campaign~']['campaignGroup~'].name;

          const ad_type = datum['pivotValue~'].type;
          switch (ad_type) {
            case 'TEXT_AD':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.TextAdCreativeVariables'];
              datum.title = entity.title;
              datum.text = entity.text;

              destinationUrl = datum['pivotValue~'].variables.clickUri;
              this.utmApdate(datum, destinationUrl);

              break;
            case 'SPONSORED_STATUS_UPDATE':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateCreativeVariables']['share~'];
              if (entity) {
                datum.creative_name = entity.subject;
                datum.entity_urn = entity.id;
                datum.title = entity.content.title;
                datum.text = entity.text.text;
                datum.thumbnail = entity.content.contentEntities[0].thumbnails ? entity.content.contentEntities[0].thumbnails[0].resolvedUrl : null;

                destinationUrl = entity.content.contentEntities[0].entityLocation;
                this.utmApdate(datum, destinationUrl);
              }

              break;
            // no utm data on inMails
            case 'SPONSORED_INMAILS':
            case 'SPONSORED_MESSAGE':
              entity = inMail[datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredInMailCreativeVariables'].content.split(':')[3]];
              datum.entity_urn = entity.id;
              datum.creative_name = entity.name;
              datum.title = `${entity.name} - ${entity.subject} (${entity.id})`;
              break;
            case 'SPONSORED_VIDEO':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredVideoCreativeVariables']['userGeneratedContentPost~'];
              if (entity) {
                datum.entity_urn = entity.id;
                const entityInfo = entity.specificContent['com.linkedin.ugc.ShareContent'];
                datum.title = entityInfo.media[0].title ? entityInfo.media[0].title.text : null;
                datum.text = entityInfo.shareCommentary.text;

                const landingPage = entityInfo.media[0].landingPage;
                if (landingPage) {
                  destinationUrl = landingPage.landingPageUrl;
                  this.utmApdate(datum, destinationUrl);
                }
              }

              break;
            // Sponsored Carousel Ad: Displays multiple images in succession in a single ad unit, each with its own description and destination link
            // we report only the first one - contentEntities[0]
            case 'SPONSORED_UPDATE_CAROUSEL':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateCarouselCreativeVariables']['share~'];
              datum.entity_urn = entity.id;
              datum.creative_name = entity.subject;
              datum.title = entity.content.contentEntities[0].title;
              datum.text = entity.text.text;

              destinationUrl = entity.content.contentEntities[0].landingPageUrl;
              this.utmApdate(datum, destinationUrl);

              break;
            case 'SPOTLIGHT_V2':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SpotlightCreativeVariablesV2'];
              datum.title = entity.headline;
              datum.text = entity.description;

              destinationUrl = datum['pivotValue~'].variables.clickUri;
              this.utmApdate(datum, destinationUrl);
              break;

            case 'JOBS_V2':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.JobsCreativeVariablesV2'];
              datum.title = entity.companyName;
              datum.text = entity.headline['com.linkedin.ads.JobsHeadline'] ? entity.headline['com.linkedin.ads.JobsHeadline'] : entity.headline.string;

              break;

            case 'FOLLOW_COMPANY_V2':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.FollowCompanyCreativeVariablesV2'];
              datum.title = entity.organizationName;
              datum.text = `${entity.description['com.linkedin.ads.FollowCompanyDescription'] || entity.description.string}, ${entity.headline['com.linkedin.ads.FollowCompanyHeadline']}`;

              break;

            case 'SPONSORED_UPDATE_JOB_POSTING':
              entity = datum['pivotValue~'].variables.data['com.linkedin.ads.SponsoredUpdateJobPostingCreativeVariables'].post['share~'];
              datum.entity_urn = entity.jobPosting;
              datum.creative_name = entity.subject;
              datum.text = entity.text.text;

              break;
            default:
              // 9 types of ads
              console.log(util.inspect(datum, {showHidden: false, depth: null}));
              throw new Error('Need to investigate new type of ads: ' + ad_type);
          }

          delete datum.dateRange;
          delete datum['pivotValue~'];
          delete datum.pivotValues;

          return {
            date,
            creative_id: datum.pivotValue.split(':')[3],
            campaign_urn,
            campaign_name,
            objective,
            campaignGroup_urn,
            campaignGroup_name,
            status,
            type: ad_type,
            bid,
            ...datum
          };
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }

    if (isCampaigns) {
      return new DataResponse(report.map(datum => ({...datum, campaign_name})));
    } else {
      return new DataResponse(report);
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
