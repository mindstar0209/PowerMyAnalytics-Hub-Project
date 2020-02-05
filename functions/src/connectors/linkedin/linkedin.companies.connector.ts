import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {AccountsService} from '../../services/accounts.service';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import {LinkedInCompaniesFollower, LinkedInCompaniesPage, LinkedInCompaniesVideoMetrics} from './linkedin.config';
import {cachedMethod} from '../../utils/cached-method/cached-method';
import fetch from 'node-fetch';
import {AuthorizationError} from '../../utils/errors/errors';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';

type LinkedInCompaniesType =
  'lifetime_follower'
  | 'lifetime_page'
  | 'lifetime_share'
  | 'daily_follower'
  | 'daily_page'
  | 'daily_share'
  | 'share'
  | 'video'
  | 'posts';

interface LinkedInCompaniesReportDataConfig extends ReportDataConfig {
  type: LinkedInCompaniesType;
  company_urn: string;
  page?: any;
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
    posts: ['date', ['ugc_urn']],
    video: ['date', ['ugc_urn']]
  };

  tablesPriority = ['daily_share', 'daily_follower', 'daily_page'];
  dateRangeExclusive = new Set<LinkedInCompaniesType>(['daily_follower', 'daily_page', 'daily_share']);

  dataStudioConfig = {
    appsScriptId: '1IhSoKPGEUrpjCrKQqF_qN0mn5Gdpnz7sSd9D5Cn1yqupHE9FSGXVAQUm',
    deploymentId: 'AKfycbzGZATqdVe5SYkiG4xuzujdfTXiuRHVxnF-p8TouWGM5ZH9x-aVR32u9m0DKTykBUww',
    templateId: '1Ewno7ZHl-6lRpF3kzIPA_i41tDUQzYjM'
  };

  reportTypes: LinkedInCompaniesType[] = ['lifetime_follower', 'lifetime_page', 'lifetime_share', 'daily_follower', 'daily_page', 'daily_share', 'posts', 'video'];

  constructor() {
    super('linkedin_companies', new LinkedInOAuthProvider());
  }

  //returns array of companies URN's and names that user is approved admin
  async companies(token: Token): Promise<LinkedInCompaniesSubAccount[]> {
    const companies = await this.provider.requestSync('/v2/organizationalEntityAcls', token.access_token, 'companies', {q: 'roleAssignee'});
    return Promise.all(companies.filter((o: any) => o.role === 'ADMINISTRATOR' && o.state === 'APPROVED').map(async o => {
      const urn = o.organizationalTarget;
      const companyDataReq = await this.request(`/v2/organizations/${urn.split(':').pop()}`, token.access_token, 'company data');
      const companyData = companyDataReq.data as any;
      return {
        urn,
        id: companyData.id,
        name: companyData.vanityName
      }
    }));
  }

  async accountConfig(account: LinkedInAccount): Promise<ConfigItem[]> {
    const companies = await this.companies(account.token);
    await AccountsService.update(this.provider.id(account), {companies});

    return [{
      type: 'SELECT_SINGLE',
      name: 'company_urn',
      displayName: 'Company',
      helpText: 'Select the company you want to report on',
      options: companies.map(a => ({label: `${a.name} (${a.urn.split(':')[2]} - ${a.id})`, value: a.urn}))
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

  buildPagesData(pageResponse: any[], type: string, dictionary?: any) {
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
      const mobileClicks: any = {};
      j.totalPageStatistics.clicks.mobileCustomButtonClickCounts.forEach((e: any) => mobileClicks[e.customButtonType] = e.clicks);
      delete j.totalPageStatistics.clicks.mobileCustomButtonClickCounts;
      j.totalPageStatistics.clicks.mobileCustomButtonClickCounts = mobileClicks;
      const desktopClick: any = {};
      j.totalPageStatistics.clicks.desktopCustomButtonClickCounts.forEach((e: any) => desktopClick[e.customButtonType] = e.clicks);
      delete j.totalPageStatistics.clicks.desktopCustomButtonClickCounts;
      j.totalPageStatistics.clicks.desktopCustomButtonClickCounts = desktopClick;

      // views
      const metrics = j.totalPageStatistics.views;
      Object.keys(metrics).forEach(key => {
        metrics[key].total = metrics[key].pageViews + metrics[key].uniquePageViews;
      });
      return j;
    });
  }

  // remove .pageViews
  pageViewsRemove(views: any) {
    Object.keys(views).forEach(key => {
      views[key] = views[key]['pageViews'];
    });
  }

  async request(path: string, token: Token, type: string, otherParams: any = {}, useStringParams: boolean = false): Promise<DataResponse> {
    const url = useStringParams ? this.provider.config.apiUrl + path : this.provider.config.apiUrl + path + '?' + new URLSearchParams(otherParams);
    const headers: any = type === 'ugc' || type === 'ugc_paging' ? {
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
      case 'ugc_paging':
        link = json.paging.links.find((l: any) => l.rel === 'next');
        if (link) { // weird share pagination
          const newPath = link.href.split('?')[1];
          extras.push(new PaginationComplexResponse(newPath));
        }
        break;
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

    const brand = config.company_urn.split(':')[2];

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
            switch (brand) {
              case 'organization':
                req = await this.request('/v2/organizationPageStatistics', account.token, 'lifetime_page', {
                  q: 'organization',
                  organization: config.company_urn
                });
                res = (req.data as any).elements[0];
                break;
              case 'organizationBrand':
                req = await this.request('/v2/brandPageStatistics', account.token, 'lifetime_page', {
                  q: 'brand',
                  brand: config.company_urn
                });
                res = (req.data as any).elements[0];
                break;
            }

            data = {};
            await Promise.all(Object.keys(LinkedInCompaniesPage).map(async type => {
              const {name, map} = LinkedInCompaniesPage[type];
              if (type in res) {
                entitiesDictionary = await cachedMethod(map, () => this.dictionary(account.token, map));
                if (type === 'totalPageStatistics') {
                  data[type] = res[type];
                  this.pageViewsRemove(data[type].views);
                } else {
                  data[type] = this.buildPagesData(res[type], name, entitiesDictionary);
                }
              }
            }));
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
            switch (brand) {
              case 'organization':
                req = await this.request('/v2/organizationPageStatistics', account.token, 'daily_page', {
                  q: 'organization',
                  organization: config.company_urn,
                  'timeIntervals.timeGranularityType': 'DAY',
                  'timeIntervals.timeRange.start': dateRange.start.getTime(),
                  'timeIntervals.timeRange.end': dateRange.end.getTime()
                });
                res = (req.data as any).elements;
                break;
              // TODO - fetch days with empty data (as in the api example - weird), linkedin support...
              case 'organizationBrand':
                return new DataResponse([]);
            }

            data = this.buildPagesDailyData(res);

            report = data.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                ...datum.totalPageStatistics
              }
            });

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
        // get posts data (without metrics)
        req = await this.request(config.page || '/v2/ugcPosts', account.token, 'ugc', {
          q: 'authors',
          authors: `List(${config.company_urn})`,
          count: 100
        }, Boolean(config.page));
        res = (req.data as any).elements;

        // get metrics by shares
        const postsIds = res.map((post: any) => post.id);
        // got timeout with 960 ids in one time - so chunkArray
        metrics = await Promise.all(chunkArray(postsIds, 100).map(async ids => {
          const metricsReq = await this.request('/v2/socialActions', account.token, 'share_socialActions', {
            ids,
          });
          return (metricsReq.data as any).results;
        }));

        const postsMetrics = metrics.reduce((a, o) => Object.assign(a, o), {});

        report = res.map((datum: any) => {
          // post main media
          const content = datum.specificContent['com.linkedin.ugc.ShareContent'];
          // console.log('media', media)
          let main_media_url = null;
          let main_media_image = null;
          if (content.media.length > 0 && content.media[0].thumbnails.length > 0) {
            main_media_url = content.media[0].originalUrl;
            main_media_image = content.media[0].thumbnails[0].url;
          }

          return {
            company_urn: config.company_urn,
            ugc_urn: datum.id,
            date: new Date(datum.created.time),
            lastModified: new Date(datum.lastModified.time),
            shareCommentary: datum.specificContent['com.linkedin.ugc.ShareContent'].shareCommentary.text,
            shareMediaCategory: datum.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory,
            main_media_url,
            main_media_image,
            metrics: postsMetrics[datum.id]
          }
        });

        return new DataResponse(report, req.extras);
      case 'video':
        // get video data (without metrics)
        req = await this.request(config.page || '/v2/ugcPosts', account.token, 'ugc', {
          q: 'authors',
          authors: `List(${config.company_urn})`,
          count: 100
        }, Boolean(config.page));
        res = (req.data as any).elements;

        const shareVideo = res.filter((element: any) => element.specificContent['com.linkedin.ugc.ShareContent'].shareMediaCategory === 'VIDEO');

        const shareVideoResMetrics: any = (await Promise.all(shareVideo.map(async (video: any) => {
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
