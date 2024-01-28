import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import {
  LinkedInAdsCompanySizeMap,
  LinkedInApiProtocolVersionHeaders,
  LinkedInApiVersionHeaders,
  LinkedInApiVersionHeadersLatestSupported,
  LinkedInCompaniesFollower,
  LinkedInCompaniesFollowerLegacyKeys,
  LinkedInCompaniesPage,
  LinkedInCompaniesVideoMetrics,
} from './linkedin.config';
import {cachedMethod} from '../../../../shared/utils/cached-method/cached-method';
import fetch from 'node-fetch';
import {AuthorizationError, UnrecoverableError} from '../../utils/errors/errors';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {accountsService} from '../../services';

type LinkedInCompaniesType =
  | 'lifetime_follower'
  | 'lifetime_page'
  | 'lifetime_share'
  | 'daily_follower'
  | 'daily_page'
  | 'daily_share'
  | 'period_page'
  | 'video'
  | 'lifetime_video'
  | 'posts';

export interface LinkedInCompaniesReportDataConfig extends ReportDataConfig {
  type: LinkedInCompaniesType;
  company_urn: string;
  page?: number;
}

export interface LinkedInCompaniesSubAccount {
  id: number;
  name: string;
  urn: string;
}

export class LinkedInCompaniesConnector extends DataConnector<
  LinkedInAccount,
  LinkedInOAuthProvider,
  LinkedInCompaniesReportDataConfig
> {
  title = 'LinkedIn Company Analytics';
  wwwConnectorId = 'linkedin-pages';

  configMainKey = 'company_urn';

  lifetimeReporting: any = {
    lifetime_follower: ['date', ['company_urn']],
    lifetime_page: ['date', ['company_urn']],
    lifetime_share: ['date', ['company_urn']],
    posts: ['date', ['ugc_urn']], // actually this table behave as dateInvariant
    lifetime_video: ['date', ['ugc_urn']], // actually this table behave as dateInvariant
  };

  interpolationIgnoreTypes = new Set<LinkedInCompaniesType>(['posts']);

  dontFetch = new Set<LinkedInCompaniesType>(['period_page']);
  dateRangeExclusive = new Set<LinkedInCompaniesType>(['daily_follower', 'daily_page', 'daily_share']);

  tablesPriority = ['daily_share', 'daily_follower', 'daily_page', 'posts', 'lifetime_video', 'video'];
  tablesJoin = {
    posts: {
      lifetime_video: {
        isUnique: true,
        keys: ['ugc_urn'],
      },
    },
    video: {
      posts: {
        isUnique: true,
        keys: ['ugc_urn'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['LINKEDIN_ANALYTICS'],
    appsScriptId: '1IhSoKPGEUrpjCrKQqF_qN0mn5Gdpnz7sSd9D5Cn1yqupHE9FSGXVAQUm',
    deploymentId: 'AKfycbzGZATqdVe5SYkiG4xuzujdfTXiuRHVxnF-p8TouWGM5ZH9x-aVR32u9m0DKTykBUww',
    templateId: '713e76c7-4542-4004-9786-84b08dc3d254',
  };

  reportTypes: LinkedInCompaniesType[] = [
    'lifetime_follower',
    'lifetime_page',
    'lifetime_share',
    'daily_follower',
    'daily_page',
    'daily_share',
    'period_page',
    'posts',
    'video',
    'lifetime_video',
  ];

  constructor() {
    super('linkedin_companies', new LinkedInOAuthProvider());
    this.init();
  }

  //returns array of companies URN's and names that user is approved admin
  async companies(token: Token): Promise<LinkedInCompaniesSubAccount[]> {
    const companies = await this.provider.requestSync(
      '/rest/organizationAcls',
      token,
      'companies',
      {
        q: 'roleAssignee',
        role: 'ADMINISTRATOR',
        state: 'APPROVED',
        projection: '(elements*(organization~(localizedName)))',
      },
      LinkedInApiVersionHeadersLatestSupported
    );

    return companies.map(o => {
      return {
        urn: o.organization,
        id: o.organization.split(':').pop(),
        name: o['organization~'].localizedName,
      };
    });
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
    await accountsService.update(this.provider.id(account), {companies});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'company_urn',
        displayName: 'Company',
        helpText: 'Select the company you want to report on',
        options: companies.map(a => ({label: this.adAccountName(a), value: a.urn})),
      },
    ];
  }

  buildFollowerData(followerResponse: any[], type: string, dictionary?: any) {
    const data: any = {organic: {}, paid: {}, total: {}};
    followerResponse.forEach(entity => {
      // get name by URN (entity[type]) from Dictionary
      let name: string;
      if (type === 'associationType') {
        name = entity[type] ? entity[type] : '';
      } else if (type === 'staffCountRange') {
        name = LinkedInAdsCompanySizeMap[entity[type]];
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
      });
    });

    Object.keys(data).forEach(k => (data[k] = Object.keys(data[k]).length > 0 ? JSON.stringify(data[k]) : null));

    return data;
  }

  async buildPagesData(res: any, token: Token) {
    const data: Dictionary = {};
    await Promise.all(
      Object.keys(LinkedInCompaniesPage).map(async type => {
        const {name, map} = LinkedInCompaniesPage[type];
        if (type in res) {
          const entitiesDictionary = await cachedMethod(map, () => this.provider.dictionary(token, map));
          if (type === 'totalPageStatistics') {
            data[type] = res[type];
            this.pageViewsRemove(data[type].views);
          } else {
            data[type] = this.buildPagesDemographic(res[type], name, entitiesDictionary);
          }
        }
      })
    );

    return data;
  }

  buildPagesDemographic(pageResponse: any[], type: string, dictionary?: any) {
    const viewsData: any = {};
    const clicksData: any = {};
    pageResponse.forEach(entity => {
      // get name by URN (entity[type]) from Dictionary
      const name = type === 'staffCountRange' ? LinkedInAdsCompanySizeMap[entity[type]] : dictionary[entity[type]];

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
    Object.keys(viewsData).forEach(
      k => (viewsData[k] = Object.keys(viewsData[k]).length > 0 ? JSON.stringify(viewsData[k]) : null)
    );

    // clicks
    if (Object.keys(clicksData).length > 0) {
      Object.keys(clicksData).forEach(
        k => (clicksData[k] = Object.keys(clicksData[k]).length > 0 ? JSON.stringify(clicksData[k]) : null)
      );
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

  async request(
    path: string,
    token: Token,
    type: string,
    otherParams: any = {},
    headers: any = {}
  ): Promise<DataResponse> {
    let url = this.provider.config.apiUrl + path;

    let res;
    console.info('requesting LinkedIn Companies', url, token.access_token, type, otherParams, headers);

    // #3939 - LinkedIn Ads API - 500 error on request to /rest/organizationPageStatistics
    if (type !== 'lifetime_share') {
      res = await fetch(url, {
        headers: {
          ...headers,
          authorization: 'Bearer ' + token.access_token,
          'content-type': 'application/x-www-form-urlencoded',
          'x-http-method-override': 'GET',
        },
        method: 'POST',
        body: typeof otherParams === 'string' ? otherParams : this.provider.queryString(otherParams),
      });
    } else {
      url = url + '?' + this.provider.queryString(otherParams);

      res = await fetch(url, {
        headers: {
          authorization: 'Bearer ' + token.access_token,
          ...headers,
        },
      });
    }
    const json = await res.json();

    if (!res.ok) {
      console.error(res.headers);
      console.error(json);
      if (json.status === 401) {
        if (json.message === 'access to the content is restricted to the company admins') {
          throw new UnrecoverableError(json.message);
        }
        throw new AuthorizationError(json.message);
      }
      if (
        type === 'posts_share' &&
        json.status === 404 &&
        json.message.indexOf(
          'Unable to get activityIds from any of the given shares. Either the shares/ugcPosts do not have corresponding activities or the organizational entity did not post them.'
        ) !== -1
      ) {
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
        if (link) {
          // weird share pagination
          if (json.elements.length !== json.paging.total) {
            // if this will be true it indicate that pagination is required. Right now all data is retrieved.
            throw new Error('Maybe need pagination');
          }
        }
        break;
      case 'ugc':
        link = json.paging.links.find((l: any) => l.rel === 'next');
        if (link) {
          // don't use the link. encoding/decoding problems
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
          if (json.elements.length === json.paging.count) {
            // regular pagination
            console.log(json);
            throw new Error('investigate need of regular pagination'); // for my best knowledge no need to, but error if did
          }
        }
    }

    return new DataResponse(json, extras);
  }

  async reportData(
    account: LinkedInAccount,
    dateRange: DateRange,
    config: LinkedInCompaniesReportDataConfig
  ): Promise<DataResponse> {
    const today = new Date();
    let req: DataResponse, res: any, data: any, report: any[], metrics, entitiesDictionary;

    switch (config.type) {
      case 'lifetime_follower':
      case 'lifetime_page':
      case 'lifetime_share':
        switch (config.type) {
          case 'lifetime_follower':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/follower-statistics?view=li-lms-2022-09&tabs=http#retrieve-lifetime-follower-statistics
            req = await this.request(
              '/rest/organizationalEntityFollowerStatistics',
              account.token,
              'lifetime_follower',
              {
                q: 'organizationalEntity',
                organizationalEntity: config.company_urn,
              },
              LinkedInApiVersionHeaders
            );
            res = req.data.elements[0];

            data = {};
            await Promise.all(
              Object.keys(LinkedInCompaniesFollower).map(async (type: any) => {
                const {name, map} = LinkedInCompaniesFollower[type];
                if (type in res) {
                  entitiesDictionary = await cachedMethod(map, () => this.provider.dictionary(account.token, map));

                  data[LinkedInCompaniesFollowerLegacyKeys[type] || type] = this.buildFollowerData(
                    res[type],
                    name,
                    entitiesDictionary
                  );
                }
              })
            );

            // calculate total followers
            // https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/organization-lookup-api#retrieve-organization-follower-count
            const totalFollowerReq = await this.request(
              `/rest/networkSizes/${config.company_urn}`,
              account.token,
              'lifetime_follower',
              {
                edgeType: 'COMPANY_FOLLOWED_BY_MEMBER', // used alternative #4270
              },
              LinkedInApiVersionHeaders
            );
            const totalFollowerRes = totalFollowerReq.data;
            data['totalFollowerStatistics'] = totalFollowerRes.firstDegreeSize;
            break;
          case 'lifetime_page':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/page-statistics?view=li-lms-2022-09&tabs=http#retrieve-lifetime-organization-page-statistics
            req = await this.request(
              '/rest/organizationPageStatistics',
              account.token,
              'lifetime_page',
              {
                q: 'organization',
                organization: config.company_urn,
              },
              LinkedInApiVersionHeaders
            );
            res = req.data.elements[0];

            data = await this.buildPagesData(res, account.token);
            break;
          case 'lifetime_share':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics?view=li-lms-2022-09&tabs=http#retrieve-lifetime-share-statistics
            req = await this.request(
              '/rest/organizationalEntityShareStatistics',
              account.token,
              'lifetime_share',
              {
                q: 'organizationalEntity',
                organizationalEntity: config.company_urn,
              },
              LinkedInApiVersionHeaders
            );
            res = req.data;
            data = res.elements[0].totalShareStatistics;
            break;
        }

        report = [
          {
            company_urn: config.company_urn,
            date: toShortISO(today),
            ...data,
          },
        ];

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
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/follower-statistics?view=li-lms-2022-09&tabs=http#retrieve-time-bound-follower-statistics
            req = await this.request(
              '/rest/organizationalEntityFollowerStatistics',
              account.token,
              'daily_follower',
              {
                q: 'organizationalEntity',
                organizationalEntity: config.company_urn,
                'timeIntervals.timeGranularityType': 'DAY',
                'timeIntervals.timeRange.start': dateRange.start.getTime(),
                'timeIntervals.timeRange.end': dateRange.end.getTime(),
              },
              LinkedInApiVersionHeaders
            );
            res = req.data.elements;
            report = res.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                organic: datum.followerGains.organicFollowerGain,
                paid: datum.followerGains.paidFollowerGain,
                total: datum.followerGains.organicFollowerGain + datum.followerGains.paidFollowerGain,
              };
            });

            return new DataResponse(report);
          case 'daily_page':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/page-statistics?view=li-lms-2022-09&tabs=http#retrieve-time-bound-organization-page-statistics
            req = await this.request(
              '/rest/organizationPageStatistics',
              account.token,
              'daily_page',
              {
                q: 'organization',
                organization: config.company_urn,
                'timeIntervals.timeGranularityType': 'DAY',
                'timeIntervals.timeRange.start': dateRange.start.getTime(),
                'timeIntervals.timeRange.end': dateRange.end.getTime(),
              },
              LinkedInApiVersionHeaders
            );
            res = req.data.elements;

            data = this.buildPagesDailyData(res);

            report = data.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                ...datum.totalPageStatistics,
              };
            });

            return new DataResponse(report);
          case 'period_page':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/page-statistics?view=li-lms-2022-09&tabs=http#retrieve-time-bound-organization-page-statistics
            req = await this.request(
              '/rest/organizationPageStatistics',
              account.token,
              'period_page',
              {
                q: 'organization',
                organization: config.company_urn,
                'timeIntervals.timeRange.start': dateRange.start.getTime(),
                'timeIntervals.timeRange.end': dateRange.end.getTime(),
              },
              LinkedInApiVersionHeadersLatestSupported
            );
            res = req.data.elements[0];

            data = await this.buildPagesData(res, account.token);

            report = [
              flatten({
                // flatten for collections flat path (data is live - not from db - not flat)
                company_urn: config.company_urn,
                date: dateRange.start,
                period: data,
              }),
            ];

            return new DataResponse(report);
          case 'daily_share':
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics?view=li-lms-2022-09&tabs=http#retrieve-time-bound-share-statistics
            req = await this.request(
              '/rest/organizationalEntityShareStatistics',
              account.token,
              'daily_share',
              {
                q: 'organizationalEntity',
                organizationalEntity: config.company_urn,
                'timeIntervals.timeGranularityType': 'DAY',
                'timeIntervals.timeRange.start': dateRange.start.getTime(),
                'timeIntervals.timeRange.end': dateRange.end.getTime(),
              },
              LinkedInApiVersionHeaders
            );
            res = req.data.elements;

            report = res.map((datum: any) => {
              return {
                date: new Date(datum.timeRange.start),
                company_urn: config.company_urn,
                ...datum.totalShareStatistics,
              };
            });

            return new DataResponse(report);
          default:
            throw new Error('Must supply type');
        }

      case 'posts':
        // get posts (without metrics)
        // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/posts-api?view=li-lms-2023-01&tabs=http#get-posts-by-urn
        req = await this.request(
          '/rest/posts',
          account.token,
          'ugc',
          {
            q: 'author',
            author: config.company_urn,
            start: config.page || 0,
            count: 50, // socialActionsReq of more than 50 entities got 500 error
          },
          {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
        );
        res = req.data.elements;

        if (res.length === 0) {
          return new DataResponse([]);
        }

        // get shares statistics
        const shares = res.filter((post: any) => post.id.split(':')[2] === 'share').map((post: any) => post.id);
        let sharesResults = [];
        if (shares.length > 0) {
          // https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics#retrieve-statistics-for-specific-shares
          const sharesReq = await this.request(
            '/rest/organizationalEntityShareStatistics',
            account.token,
            'posts_share',
            {
              q: 'organizationalEntity',
              organizationalEntity: config.company_urn,
              shares,
            },
            LinkedInApiVersionHeaders
          );
          sharesResults = sharesReq.data.elements || []; // if 404 error (handle in request method)
        }
        const sharesResultsMap: Dictionary = {};
        sharesResults.forEach((s: any) => (sharesResultsMap[s.share] = s.totalShareStatistics));

        // get ugcPosts statistics
        const ugcPosts = res.filter((post: any) => post.id.split(':')[2] === 'ugcPost').map((post: any) => post.id);
        let ugcResults = [];
        if (ugcPosts.length > 0) {
          try {
            // 404 - Unable to get activityIds from any of the given shares. Either the shares/ugcPosts do not have corresponding activities or the organizational entity did not post them.
            // https://docs.microsoft.com/en-us/linkedin/marketing/integrations/community-management/organizations/share-statistics#retrieve-statistics-for-specific-ugc-posts
            const ugcReq = await this.request(
              '/rest/organizationalEntityShareStatistics',
              account.token,
              'posts_ugc',
              {
                q: 'organizationalEntity',
                organizationalEntity: config.company_urn,
                ugcPosts,
              },
              LinkedInApiVersionHeaders
            );
            ugcResults = ugcReq.data.elements;
          } catch (e) {
            // instead of return an empty array they are throwing an error...
            if (
              !(
                e.message ===
                '404 - Unable to get activityIds from any of the given shares. Either the shares/ugcPosts do not have corresponding activities or the organizational entity did not post them.'
              )
            ) {
              throw new Error(e);
            }
          }
        }
        const ugcResultsMap: Dictionary = {};
        ugcResults.forEach((s: any) => (ugcResultsMap[s.ugcPost] = s.totalShareStatistics));

        const statisticsMap: Dictionary = {...sharesResultsMap, ...ugcResultsMap};
        let socialActionsMap: Dictionary = {};

        // get socialActions metrics
        // this endpoint requires new scope old scope r_organization_social was deprecated issue #4222
        if (account.token.scope && account.token.scope.includes('r_organization_social_feed')) {
          const ids = res.map((post: any) => post.id);
          // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/network-update-social-actions?view=li-lms-2022-09&tabs=http#retrieve-social-actions
          const socialActionsReq = await this.request(
            '/rest/socialActions',
            account.token,
            'share_socialActions',
            {
              ids,
            },
            LinkedInApiVersionHeaders
          );
          socialActionsMap = socialActionsReq.data.results;
        }
        const imagesUrns: Set<string> = new Set();
        const videosUrns: Set<string> = new Set();
        report = res.map((datum: any) => {
          let contentType = '';
          let content: any = {};
          let mediaUrn = '';
          if (datum.content && Object.keys(datum.content).length > 0) {
            contentType = Object.keys(datum.content)[0];
            content = datum.content[contentType];

            // collect images and videos urns
            switch (contentType) {
              case 'media':
                mediaUrn = content.id;
                break;
              case 'article':
                mediaUrn = content.thumbnail || '';
                break;
            }
            if (mediaUrn.includes(':image:')) {
              imagesUrns.add(mediaUrn);
            }
            if (mediaUrn.includes(':video:')) {
              videosUrns.add(mediaUrn);
            }
          }

          return {
            company_urn: config.company_urn,
            ugc_urn: datum.id,
            date: new Date(datum.createdAt),
            lastModified: new Date(datum.lastModifiedAt),
            firstPublishedAt: new Date(datum.publishedAt),
            // author_name, // TODO missing actor info with the new Posts API https://linkedin.zendesk.com/hc/en-us/requests/30823
            title: content.title || datum.commentary,
            description: content.description,
            shareCommentary: datum.commentary,
            shareMediaCategory: contentType,
            media_urn: mediaUrn,
            metrics: socialActionsMap[datum.id] || {},
            ...statisticsMap[datum.id],
          };
        });

        // get images and videos
        let images: Dictionary = {};
        if (imagesUrns.size > 0) {
          try {
            // some images are not reachable because of permissions issues ("Invalid asset owner urn") https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/images-api?view=li-lms-2023-01&tabs=http#permissions-1
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/images-api?view=li-lms-2023-01&tabs=http#batch-get-images
            const imagesReq = await this.request(
              '/rest/images',
              account.token,
              'ugc_videoAnalytics',
              `ids=List(${[...imagesUrns].map(encodeURIComponent).join(',')})`,
              {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
            );
            images = imagesReq.data.results;
          } catch (e) {
            console.warn(e);
          }
        }

        let videos: Dictionary = {};
        if (videosUrns.size > 0) {
          try {
            // some videos are not reachable because of permissions issues https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/videos-api?view=li-lms-2023-01&tabs=http#permissions
            // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/videos-api?view=li-lms-2023-01&tabs=http#batch-get-a-video
            const videosReq = await this.request(
              '/rest/videos',
              account.token,
              'ugc_videoAnalytics',
              `ids=List(${[...videosUrns].map(encodeURIComponent).join(',')})`,
              {...LinkedInApiVersionHeaders, ...LinkedInApiProtocolVersionHeaders}
            );
            videos = videosReq.data.results;
          } catch (e) {
            console.warn(e);
          }
        }

        report = report.map((datum: any) => {
          if (datum.media_urn in images) {
            datum.main_media_url = datum.main_media_image = images[datum.media_urn].downloadUrl;
          }
          if (datum.media_urn in videos) {
            datum.main_media_url = videos[datum.media_urn].downloadUrl;
            datum.main_media_image = videos[datum.media_urn].thumbnail;
          }

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'video':
      case 'lifetime_video':
        // get video data (without metrics)
        // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/posts-api?view=li-lms-2022-09&tabs=http#find-posts-by-authors
        req = await this.request(
          '/rest/posts',
          account.token,
          'ugc',
          {
            q: 'author',
            author: config.company_urn,
            start: config.page || 0,
            count: 90,
          },
          {
            ...LinkedInApiVersionHeaders,
            ...LinkedInApiProtocolVersionHeaders,
          }
        );
        res = req.data.elements;

        const shareVideo = res.filter(
          (element: any) =>
            element.content && 'media' in element.content && element.content.media.id.includes(':video:') // for example urn:li:video:C5605AQHozbFkgbVntw
        );

        let shareVideoResMetrics: any;
        switch (config.type) {
          case 'video': // daily
            shareVideoResMetrics = (
              await Promise.all(
                shareVideo.map(async (video: any) => {
                  metrics = (
                    await Promise.all(
                      LinkedInCompaniesVideoMetrics.map(async metric => {
                        let videoMetricArrayRes;
                        try {
                          const params = new URLSearchParams({
                            q: 'entity',
                            entity: `${video.id}`,
                            type: metric,
                            aggregation: 'DAY',
                          });
                          const otherParams = `${params.toString()}&timeRange=(start:${dateRange.start.getTime()},end:${dateRange.end.getTime()})`; // #3997 timeRange must not be encoded

                          // https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/video-analytics-api?view=li-lms-2023-01&tabs=http#tabpanel_1_http
                          videoMetricArrayRes = await this.request(
                            '/rest/videoAnalytics',
                            account.token,
                            'ugc_videoAnalytics',
                            otherParams,
                            {
                              ...LinkedInApiVersionHeaders,
                              ...LinkedInApiProtocolVersionHeaders,
                            }
                          );
                        } catch (e) {
                          // linkedin error in some cases of videos for unknown reason, maybe the six months limit (https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/video-analytics-api?view=li-lms-unversioned&tabs=http#retrieve-analytics-data-for-a-video-entity)
                          if (e.message.includes('404') || e.message.includes('no video asset is found')) {
                            return [];
                          }
                          throw new Error(e.message);
                        }

                        const videoMetricArray = videoMetricArrayRes.data.elements;
                        return videoMetricArray.map((m: any) => {
                          return {
                            date: new Date(m.timeRange.start).toISOString().substr(0, 10),
                            metric: {[m['statisticsType']]: m.value},
                          };
                        });
                      })
                    )
                  ).reduce((a, b) => a.concat(b), []);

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
                })
              )
            ).reduce((a, o) => Object.assign(a, o), {});

            report = shareVideo
              .map((v: any) => {
                return Object.keys(shareVideoResMetrics[v.id]).map(date => ({
                  ugc_urn: v.id,
                  date,
                  metrics: shareVideoResMetrics[v.id][date],
                }));
              })
              .reduce((a: any[], b: any[]) => a.concat(b), []);

            // generate null rows for dates that not in the report
            if (!config.fields && !config.page) {
              // padding only on first page with start and end date
              report = report.concat([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
            }
            break;
          case 'lifetime_video': // as in the UI
            shareVideoResMetrics = (
              await Promise.all(
                shareVideo.map(async (video: any) => {
                  metrics = (
                    await Promise.all(
                      LinkedInCompaniesVideoMetrics.map(async (metric: any) => {
                        let videoMetricReq;
                        try {
                          videoMetricReq = await this.request(
                            '/rest/videoAnalytics',
                            account.token,
                            'ugc_videoAnalytics',
                            {
                              q: 'entity',
                              entity: `${video.id}`,
                              type: metric,
                            },
                            {
                              ...LinkedInApiVersionHeaders,
                              ...LinkedInApiProtocolVersionHeaders,
                            }
                          );
                        } catch (e) {
                          // linkedin error in some cases of videos for unknown reason, maybe the six months limit (https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/video-analytics-api?view=li-lms-2023-01&tabs=http#retrieve-analytics-data-for-a-video-entity)
                          if (e.message.includes('404') || e.message.includes('no video asset is found')) {
                            return {};
                          }
                          throw new Error(e.message);
                        }

                        const videoMetric = videoMetricReq.data.elements[0];
                        return videoMetric ? {[videoMetric['statisticsType']]: videoMetric.value} : {};
                      })
                    )
                  ).reduce((a, o) => Object.assign(a, o), {});
                  return {[video.id]: metrics};
                })
              )
            ).reduce((a, o) => Object.assign(a, o), {});

            report = shareVideo.map((v: any) => ({
              ugc_urn: v.id,
              date: new Date(v.createdAt),
              lifetime_metrics: shareVideoResMetrics[v.id],
            }));
            break;
          default:
            throw new Error('Must supply type');
        }

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: LinkedInAccount) {
    const companies = account.companies || [];

    const configs: any[] = companies.map(a => ({company_urn: a.urn}));

    const tasks: Dictionary<Omit<LinkedInCompaniesReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(k => (tasks[k] = configs));

    return tasks;
  }

  private adAccountName(adAccount: LinkedInCompaniesSubAccount) {
    return `${adAccount.name} (${adAccount.urn.split(':')[2]} - ${adAccount.id})`;
  }
}
