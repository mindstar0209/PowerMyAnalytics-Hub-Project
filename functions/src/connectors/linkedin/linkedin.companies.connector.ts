import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {AccountsService} from '../../services/accounts.service';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import {LinkedInCompaniesFollower, LinkedInCompaniesPage, LinkedInCompaniesVideoMetrics} from './linkedin.config';
import {cachedMethod} from '../../utils/cached-method/cached-method';
import fetch from 'node-fetch';
import {AuthorizationError} from '../../utils/errors/errors';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {flatten} from '../../../../shared/utils/flatten/flatten';

type LinkedInCompaniesType =
  'lifetime_follower'
  | 'lifetime_page'
  | 'lifetime_share'
  | 'daily_follower'
  | 'daily_page'
  | 'daily_share'
  | 'period_page'
  | 'share'
  | 'video'
  | 'lifetime_video'
  | 'posts';

export interface LinkedInCompaniesReportDataConfig extends ReportDataConfig {
  type: LinkedInCompaniesType;
  company_urn: string;
  page?: number;
}

export interface LinkedInCompaniesSubAccount {
  id: number,
  name: string,
  urn: string
}

export class LinkedInCompaniesConnector extends DataConnector<LinkedInAccount, LinkedInOAuthProvider, LinkedInCompaniesReportDataConfig> {
  title = 'LinkedIn Companies';

  configMainKey = 'company_urn';

  lifetimeReporting: any = {
    lifetime_follower: ['date', ['company_urn']],
    lifetime_page: ['date', ['company_urn']],
    lifetime_share: ['date', ['company_urn']],
    posts: ['date', ['ugc_urn']], // actually this table behave as dateInvariant
    lifetime_video: ['date', ['ugc_urn']] // actually this table behave as dateInvariant
  };

  dontFetch = new Set<LinkedInCompaniesType>(['period_page']);
  dateRangeExclusive = new Set<LinkedInCompaniesType>(['daily_follower', 'daily_page', 'daily_share']);

  tablesPriority = ['daily_share', 'daily_follower', 'daily_page', 'posts', 'lifetime_video'];
  tablesJoin = {
    posts: {
      lifetime_video: {
        isUnique: true,
        keys: ['ugc_urn']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1IhSoKPGEUrpjCrKQqF_qN0mn5Gdpnz7sSd9D5Cn1yqupHE9FSGXVAQUm',
    deploymentId: 'AKfycbzGZATqdVe5SYkiG4xuzujdfTXiuRHVxnF-p8TouWGM5ZH9x-aVR32u9m0DKTykBUww',
    templateId: '1Ewno7ZHl-6lRpF3kzIPA_i41tDUQzYjM'
  };

  reportTypes: LinkedInCompaniesType[] = ['lifetime_follower', 'lifetime_page', 'lifetime_share', 'daily_follower', 'daily_page', 'daily_share', 'period_page', 'posts', 'video',  'lifetime_video'];

  constructor() {
    super('linkedin_companies', new LinkedInOAuthProvider());
  }

  //returns array of companies URN's and names that user is approved admin
  async companies(token: Token): Promise<LinkedInCompaniesSubAccount[]> {
    const companies = await this.provider.requestSync('/v2/organizationAcls', token, 'companies', {
      q: 'roleAssignee',
      role: 'ADMINISTRATOR',
      state: 'APPROVED',
      projection: '(elements*(organization~(localizedName)))'
    });

    return companies.map(o => {
      return {
        urn: o.organization,
        id: o.organization.split(':').pop(),
        name: o['organization~'].localizedName
      }
    });
  }

  private adAccountName(adAccount: LinkedInCompaniesSubAccount) {
    return `${adAccount.name} (${adAccount.urn.split(':')[2]} - ${adAccount.id})`
  }

  getConfigName(account: LinkedInAccount, config: any) {
    const accounts = account.companies || [];
    const adAccount = accounts.find(a => a.urn === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: LinkedInAccount): Promise<ConfigItem[]> {
    const companies = await this.companies(account.token);
    await AccountsService.update(this.provider.id(account), {companies});

    return [{
      type: 'SELECT_SINGLE',
      name: 'company_urn',
      displayName: 'Company',
      helpText: 'Select the company you want to report on',
      options: companies.map(a => ({label: this.adAccountName(a), value: a.urn}))
    }]
  }

  // URN String = URN name
  async dictionary(token: Token, map: string) {
    const dictionary: any = {};
    let entities: any[];

    switch (map) {
      // dictionary path 1
      case 'seniorities':
      case 'industries':
      case 'functions':
        entities = await this.provider.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => dictionary[p['$URN']] = p.name.localized.en_US);
        break;
      // dictionary path 2
      case 'regions':
      case 'countries':
        entities = await this.provider.requestSync(`/v2/${map}`, token, map);
        entities.forEach((p: any) => dictionary[p['$URN']] = p.name.value);
        break;
    }
    return dictionary;
  }

  buildFollowerData(followerResponse: any[], type: string, dictionary?: any) {
    const data: any = {organic: {}, paid: {}, total: {}};
    followerResponse.forEach(entity => {
      // get name by URN (entity[type]) from Dictionary
      let name: string;
      if (type === 'associationType' || type === 'staffCountRange') {
        name = entity[type] ? entity[type] : '';
      } else {
        name = dictionary[entity[type]];
      }

      data.organic[name] = entity.followerCounts.organicFollowerCount;
      data.paid[name] = entity.followerCounts.paidFollowerCount;
      data.total[name] = entity.followerCounts.organicFollowerCount + entity.followerCounts.paidFollowerCount;

      // delete objects with value 0
      Object.keys(data).forEach(k => {
        if (data[k][name] === 0) {
          delete data[k][name];
        }
      })
    });

    Object.keys(data).forEach(k =>
      data[k] = Object.keys(data[k]).length > 0 ? JSON.stringify(data[k]) : null);

    return data;
  }

  async buildPagesData(res: any, token: Token) {
    let data: any, entitiesDictionary;

    data = {};
    await Promise.all(Object.keys(LinkedInCompaniesPage).map(async type => {
      const {name, map} = LinkedInCompaniesPage[type];
      if (type in res) {
        entitiesDictionary = await cachedMethod(map, () => this.dictionary(token, map));
        if (type === 'totalPageStatistics') {
          data[type] = res[type];
          this.pageViewsRemove(data[type].views);
        } else {
          data[type] = this.buildPagesDemographic(res[type], name, entitiesDictionary);
        }
      }
    }));

    return data;
  }

  buildPagesDemographic(pageResponse: any[], type: string, dictionary?: any) {
    const viewsData: any = {};
    const clicksData: any = {};
    pageResponse.forEach(entity => {
      // get name by URN (entity[type]) from Dictionary
      const name = type === 'staffCountRange' ? entity[type] : dictionary[entity[type]];

      // Views
      Object.keys(entity.pageStatistics.views).forEach(key => {
        if (!(key in viewsData)) {
          viewsData[key] = {};
        }
        // add the name value to the key
        const dViews = entity.pageStatistics.views[key]['pageViews'];
        if (dViews > 0) {
          viewsData[key][name] = dViews;
        }
      });

      // Clicks (no clicks data in tested account and in the documentation. But 'totalPageStatistics' have clicks. So I wrote this 'if' in any case)
      if ('clicks' in entity.pageStatistics) {
        Object.keys(entity.pageStatistics.clicks).forEach(key => {
          if (!(key in clicksData)) {
            clicksData[key] = {};
          }
          // add the name value to the key
          const dClicks = entity.pageStatistics.clicks[key];
          if (dClicks > 0) {
            clicksData[key][name] = dClicks;
          }
        });
      }
    });

    // views
    Object.keys(viewsData).forEach(k =>
      viewsData[k] = Object.keys(viewsData[k]).length > 0 ? JSON.stringify(viewsData[k]) : null);

    // clicks
    if (Object.keys(clicksData).length > 0) {
      Object.keys(clicksData).forEach(k =>
        clicksData[k] = Object.keys(clicksData[k]).length > 0 ? JSON.stringify(clicksData[k]) : null);
    }

    return {clicks: clicksData, views: viewsData};
  }

  buildPagesDailyData(pageDailyRes: any[]) {
    return pageDailyRes.map(j => {
      // clicks
      const totalClicks: any = {};

      const mobileClicks: any = {total: 0};
      j.totalPageStatistics.clicks.mobileCustomButtonClickCounts.forEach((e: any) => {
        mobileClicks[e.customButtonType] = e.clicks;
        mobileClicks.total += e.clicks;
        totalClicks[e.customButtonType] = e.clicks;
      });
      delete j.totalPageStatistics.clicks.mobileCustomButtonClickCounts;
      j.totalPageStatistics.clicks.mobileCustomButtonClickCounts = mobileClicks;

      const desktopClicks: any = {total: 0};
      j.totalPageStatistics.clicks.desktopCustomButtonClickCounts.forEach((e: any) => {
        desktopClicks[e.customButtonType] = e.clicks;
        desktopClicks.total += e.clicks;
        totalClicks[e.customButtonType] += e.clicks; // defined in the mobile clicks section
      });
      delete j.totalPageStatistics.clicks.desktopCustomButtonClickCounts;
      j.totalPageStatistics.clicks.desktopCustomButtonClickCounts = desktopClicks;

      totalClicks.total = mobileClicks.total + desktopClicks.total;
      j.totalPageStatistics.clicks.totalCustomButtonClickCounts = totalClicks;

      return j;
    });
  }

  // remove .pageViews
  pageViewsRemove(views: any) {
    Object.keys(views).forEach(key => {
      views[key] = views[key]['pageViews'];
    });
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const url = this.provider.config.apiUrl + path + '?' + this.provider.queryString(otherParams);
    const headers: any = type === 'ugc' ? {
      'authorization': 'Bearer ' + token.access_token,
      'x-restli-protocol-version': '2.0.0'
    } : {'authorization': 'Bearer ' + token.access_token};

    console.info('requesting LinkedIn Companies', url, token.access_token, type, otherParams, headers);

    const res = await fetch(url, {headers});
    const json = await res.json();

    if (!res.ok) {
      console.error(res.headers);
      console.error(json);
      if (json.status === 401) {
        throw new AuthorizationError(json.message);
      }
      if (type === 'posts_share' && json.status === 404 && json.message === 'Unable to get activityIds from any of the given shares. Either the shares/ugcPosts do not have corresponding activities or the organizational entity did not post them.') {
        return new DataResponse([]);
      }
      throw new Error(json.status + ' - ' + json.message);
    }

    // pagination
    let link;
    const extras = [];
    switch (type) {
      case 'daily_follower':
      case 'daily_page':
      case 'daily_share':
        link = json.paging.links.find((l: any) => l.rel === 'next');
        if (link) { // weird share pagination
          console.log(json);
          throw new Error('in daily weird pagination');
        }
        break;
      case 'ugc':
        link = json.paging.links.find((l: any) => l.rel === 'next');
        if (link) { // don't use the link. encoding/decoding problems
          extras.push(new PaginationComplexResponse(otherParams.start + otherParams.count));
        }
        break;
      case 'posts_share':
      case 'posts_ugc':
      case 'share_socialActions':
      case 'ugc_videoAnalytics':
        break;
      default:
        if ('paging' in json) {
          if (json.elements.length === json.paging.count) { // regular pagination
            console.log(json);
            throw new Error('investigate need of regular pagination'); // for my best knowledge no need to, but error if did
          }
        }
    }

    return new DataResponse(json, extras);
  }

  async reportData(account: LinkedInAccount, dateRange: DateRange, config: LinkedInCompaniesReportDataConfig): Promise<DataResponse> {
    const today = new Date();
    let req: DataResponse, res: any, data: any, report: any[], metrics, entitiesDictionary;

    switch (config.type) {
      case 'lifetime_follower':
      case 'lifetime_page':
      case 'lifetime_share':
        switch (config.type) {
          case 'lifetime_follower':
            req = await this.request('/v2/organizationalEntityFollowerStatistics', account.token, 'lifetime_follower', {
              q: 'organizationalEntity',
              organizationalEntity: config.company_urn
            });
            res = (req.data as any).elements[0];

            data = {};
            await Promise.all(Object.keys(LinkedInCompaniesFollower).map(async (type: any) => {
              const {name, map} = LinkedInCompaniesFollower[type];
              if (type in res) {
                entitiesDictionary = await cachedMethod(map, () => this.dictionary(account.token, map));
                data[type] = this.buildFollowerData(res[type], name, entitiesDictionary);
              }
            }));

            // calculate total followers
            const totalObj = data.followerCountsByAssociationType.total ? JSON.parse(data.followerCountsByAssociationType.total) : {};
            data['totalFollowerStatistics'] = Object.keys(totalObj).map(k => totalObj[k]).reduce((a, b) => a + b, 0);
            break;
          case 'lifetime_page':
            req = await this.request('/v2/organizationPageStatistics', account.token, 'lifetime_page', {
              q: 'organization',
              organization: config.company_urn
            });
            res = (req.data as any).elements[0];

            data = await this.buildPagesData(res, account.token);
            break;
          case 'lifetime_share':
            req = await this.request('/v2/organizationalEntityShareStatistics', account.token, 'lifetime_share', {
              q: 'organizationalEntity',
              organizationalEntity: config.company_urn
            });
            res = req.data as any;
            data = res.elements[0].totalShareStatistics;
            break;
        }

        report = [{
          company_urn: config.company_urn,
          date: toShortISO(today) + ' 00:00:00',
          ...data
        }];

        return new DataResponse(report);
      case 'daily_follower':
      case 'daily_page':
      case 'period_page':
      case 'daily_share':
        // can fetch daily only 12 months back from today
        const earliest = new Date(today.getTime() - 365 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        // can fetch daily until 2 days from today
        const latest = new Date(today.getTime() - dayTime);
        if (dateRange.end > latest) {
          dateRange.end = latest;
        }
        // for error: End time must be greater than start time by at least one multiple of the granularity type [DAY]
        if (toShortISO(dateRange.start) === toShortISO(dateRange.end)) {
          return new DataResponse([]);
        }
        if (dateRange.start > dateRange.end) {
          return new DataResponse([]);
        }

        switch (config.type) {
          case 'daily_follower':
            req = await this.request('/v2/organizationalEntityFollowerStatistics', account.token, 'daily_follower', {
              q: 'organizationalEntity',
              organizationalEntity: config.company_urn,
              'timeIntervals.timeGranularityType': 'DAY',
              'timeIntervals.timeRange.start': dateRange.start.getTime(),
              'timeIntervals.timeRange.end': dateRange.end.getTime()
            });
            res = (req.data as any).elements;
            report = res.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                organic: datum.followerGains.organicFollowerGain,
                paid: datum.followerGains.paidFollowerGain,
                total: datum.followerGains.organicFollowerGain + datum.followerGains.paidFollowerGain
              }
            });

            return new DataResponse(report);
          case 'daily_page':
            req = await this.request('/v2/organizationPageStatistics', account.token, 'daily_page', {
              q: 'organization',
              organization: config.company_urn,
              'timeIntervals.timeGranularityType': 'DAY',
              'timeIntervals.timeRange.start': dateRange.start.getTime(),
              'timeIntervals.timeRange.end': dateRange.end.getTime()
            });
            res = (req.data as any).elements;

            data = this.buildPagesDailyData(res);

            report = data.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                ...datum.totalPageStatistics
              }
            });

            return new DataResponse(report);
          case 'period_page':
            req = await this.request('/v2/organizationPageStatistics', account.token, 'period_page', {
              q: 'organization',
              organization: config.company_urn,
              'timeIntervals.timeRange.start': dateRange.start.getTime(),
              'timeIntervals.timeRange.end': dateRange.end.getTime()
            });
            res = (req.data as any).elements[0];

            data = await this.buildPagesData(res, account.token);

            report = [flatten({ // flatten for collections flat path (data is live - not from db - not flat)
              company_urn: config.company_urn,
              date: dateRange.start,
              period: data
            })];

            return new DataResponse(report);
          case 'daily_share':
            req = await this.request('/v2/organizationalEntityShareStatistics', account.token, 'daily_share', {
              q: 'organizationalEntity',
              organizationalEntity: config.company_urn,
              'timeIntervals.timeGranularityType': 'DAY',
              'timeIntervals.timeRange.start': dateRange.start.getTime(),
              'timeIntervals.timeRange.end': dateRange.end.getTime()
            });
            res = (req.data as any).elements;

            report = res.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                ...datum.totalShareStatistics
              }
            });

            return new DataResponse(report);
          default:
            throw new Error('Must supply type');
        }

      case 'posts':
        // get posts (without metrics)
        req = await this.request('/v2/ugcPosts', account.token, 'ugc', {
          q: 'authors',
          authors: `List(${config.company_urn})`,
          projection: `(*,elements(*(*,created(*,actor~(localizedFirstName,localizedLastName)))))`,
          start: config.page || 0,
          count: 50 // socialActionsReq of more then 50 entities got 500 error
        });
        res = (req.data as any).elements;

        if (res.length === 0) {
          return new DataResponse([]);
        }

        // get shares statistics https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics#retrieve-statistics-for-specific-shares
        const shares = res.filter((post: any) => post.id.split(':')[2] === 'share').map((post: any) => post.id);
        let sharesResults = [];
        if (shares.length > 0) {
          const sharesReq = await this.request('/v2/organizationalEntityShareStatistics', account.token, 'posts_share', {
            q: 'organizationalEntity',
            organizationalEntity: config.company_urn,
            shares
          });
          sharesResults = (sharesReq.data as any).elements || []; // if 404 error (handle in request method)
        }
        const sharesResultsMap: Dictionary = {};
        sharesResults.forEach((s: any) => sharesResultsMap[s.share] = s.totalShareStatistics);

        // get ugcPosts statistics https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics#retrieve-statistics-for-specific-ugc-posts
        const ugcPosts = res.filter((post: any) => post.id.split(':')[2] === 'ugcPost').map((post: any) => post.id);
        let ugcResults = [];
        if (ugcResults.length > 0) {
          const ugcReq = await this.request('/v2/organizationalEntityShareStatistics', account.token, 'posts_ugc', {
            q: 'organizationalEntity',
            organizationalEntity: config.company_urn,
            ugcPosts
          });
          ugcResults = (ugcReq.data as any).elements;
        }
        const ugcResultsMap: Dictionary = {};
        ugcResults.forEach((s: any) => ugcResultsMap[s.ugcPost] = s.totalShareStatistics);

        const statisticsMap: Dictionary = {...sharesResultsMap, ...ugcResultsMap};

        // get socialActions metrics https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/network-update-social-actions#batch_get-summary-of-social-actions
        const ids = res.map((post: any) => post.id);
        const socialActionsReq = await this.request('/v2/socialActions', account.token, 'share_socialActions', {
          ids,
        });
        const socialActionsMap: Dictionary = (socialActionsReq.data as any).results;

        report = res.map((datum: any) => {
          // post main media
          const content = datum.specificContent['com.linkedin.ugc.ShareContent'];

          let main_media_url = null;
          let main_media_image = null;
          if (content.media.length > 0 && content.media[0].thumbnails.length > 0) {
            main_media_url = content.media[0].originalUrl;
            main_media_image = content.media[0].thumbnails[0].url;
          }

          // try get share title
          const title = content.media.length > 0 && content.media[0].title && content.media[0].title.text ? content.media[0].title.text : content.shareCommentary.text;

          const author = datum.created['actor~'];
          const author_name = author && author.localizedFirstName ? author.localizedFirstName + ' ' + author.localizedLastName : null;

          return {
            company_urn: config.company_urn,
            ugc_urn: datum.id,
            date: new Date(datum.created.time),
            lastModified: new Date(datum.lastModified.time),
            author_name,
            title,
            shareCommentary: content.shareCommentary.text,
            shareMediaCategory: content.shareMediaCategory,
            main_media_url,
            main_media_image,
            metrics: socialActionsMap[datum.id],
            ...statisticsMap[datum.id]
          }
        });

        return new DataResponse(report, req.extras);
      case 'video':
      case 'lifetime_video':
        // get video data (without metrics)
        req = await this.request('/v2/ugcPosts', account.token, 'ugc', {
          q: 'authors',
          authors: `List(${config.company_urn})`,
          start: config.page || 0,
          count: 100
        });
        res = (req.data as any).elements;

        const shareVideo = res.filter((element: any) => element.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory === 'VIDEO');

        let shareVideoResMetrics: any;
        switch (config.type) {
          case 'video': // daily
            shareVideoResMetrics = (await Promise.all(shareVideo.map(async (video: any) => {
              metrics = (await Promise.all(LinkedInCompaniesVideoMetrics.map(async metric => {
                let videoMetricArray, videoMetricArrayRes;
                try {
                  videoMetricArrayRes = await this.request('/v2/videoAnalytics', account.token, 'ugc_videoAnalytics', {
                    q: 'entity',
                    entity: `${video.id}`,
                    type: metric,
                    aggregation: 'DAY',
                    'timeRange.start': dateRange.start.getTime(),
                    'timeRange.end': dateRange.end.getTime()
                  });
                } catch (e) { // linkedin error in some cases of videos for unknown reason
                  if (e.message.indexOf('404') > -1) {
                    return [];
                  }
                  throw new Error(e.message);
                }

                videoMetricArray = (videoMetricArrayRes.data as any).elements;
                return videoMetricArray.map((m: any) => {
                  return {
                    date: new Date(m.timeRange.start).toISOString().substr(0, 10),
                    metric: {[m['statisticsType']]: m.value}
                  }
                })
              }))).reduce((a, b) => a.concat(b), []);

              // group metrics by date
              const metricsByDate: Dictionary<any> = {};
              metrics.forEach((m: any) => {
                if (metricsByDate[m.date]) {
                  metricsByDate[m.date] = {...metricsByDate[m.date], ...m.metric};
                } else {
                  metricsByDate[m.date] = m.metric;
                }
              });

              return {[video.id]: metricsByDate};
            }))).reduce((a, o) => Object.assign(a, o), {});


            report = shareVideo.map((v: any) => {
              const shareCommentary = v.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary;
              if ('attributes' in shareCommentary) {
                delete shareCommentary.attributes
              }

              const dimensions = {
                ugc_urn: v.id,
                created: new Date(v.created.time),
                lastModified: new Date(v.lastModified.time),
                shareCommentary,
                shareMediaCategory: v.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory
              };

              return Object.keys(shareVideoResMetrics[v.id]).map(date => ({
                date,
                ...dimensions,
                metrics: shareVideoResMetrics[v.id][date]
              }));

            }).reduce((a: any[], b: any[]) => a.concat(b), []);

            // generate null rows for dates that not in the report
            if (!config.fields) {
              const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
              const reportDates = new Set(report.map(datum => datum.date));

              dates.forEach(date => {
                if (!reportDates.has(date)) {
                  report.push({date})
                }
              });
            }
            break;
          case 'lifetime_video': // as in the UI
            shareVideoResMetrics = (await Promise.all(shareVideo.map(async (video: any) => {
              metrics = (await Promise.all(LinkedInCompaniesVideoMetrics.map(async (metric: any) => {
                let videoMetricReq;
                try {
                  videoMetricReq = (await this.request('/v2/videoAnalytics', account.token, 'ugc_videoAnalytics', {
                    q: 'entity',
                    entity: `${video.id}`,
                    type: metric
                  }));
                } catch (e) { // linkedin error in some cases of videos for unknown reason
                  if (e.message.indexOf('404') > -1) {
                    return {};
                  }
                  throw new Error(e.message);
                }

                const videoMetric = (videoMetricReq.data as any).elements[0];
                return videoMetric ? {[videoMetric['statisticsType']]: videoMetric.value} : {};
              }))).reduce((a, o) => Object.assign(a, o), {});
              return {[video.id]: metrics};
            }))).reduce((a, o) => Object.assign(a, o), {});


            report = shareVideo.map((v: any) => ({
              ugc_urn: v.id,
              date: new Date(v.created.time),
              lifetime_metrics: shareVideoResMetrics[v.id]
            }));
            break;
        }

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: LinkedInAccount) {
    const companies = account.companies || [];

    const configs: any[] = companies.map(a => ({company_urn: a.urn}));

    const tasks: Dictionary<Omit<LinkedInCompaniesReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(k => tasks[k] = configs);

    return tasks;
  }
}
