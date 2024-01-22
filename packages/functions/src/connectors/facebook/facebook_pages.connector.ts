import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {FacebookAccount, FacebookOAuthProvider} from './facebook.oauth';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {
  facebookPagesFieldsLegacyToAPI,
  pageMetrics,
  postFields,
  postInsightsReactions,
  postMetrics,
  postMetricsReactions,
  postReactions,
  recommendationsFields,
  videoFields,
} from './facebook.config';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import * as url from 'url';
import {DataResponse} from '../base/data-response/data-response';
import {FacebookInstagramType} from './facebook_instagram.connector';
import {accountsService} from '../../services';
import * as express from 'express';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';

const moment = require('moment-timezone');

export type FacebookPagesType = 'page' | 'pages' | 'pages_lifetime' | 'posts' | 'videos' | 'recommendations';

export interface FacebookPagesReportDataConfig extends ReportDataConfig {
  type: FacebookPagesType;
  page_id: string;
  page?: any;
}

export interface FacebookPage {
  id: string;
  name: string;
  username?: string;
  access_token: string;
  instagram_business_account?: {
    id: string;
  };
}

export function flattenArrays(datum: Dictionary<any>) {
  const toString = (o: any): string =>
    typeof o === 'object' ? Object.values(o).map(toString).join(',') : o.toString();

  if (!datum) {
    return;
  }

  for (const [key, value] of Object.entries(datum)) {
    if (Array.isArray(value)) {
      datum[key] = value.length > 0 ? value.map(toString).join(',') : null;
    } else if (typeof value === 'object') {
      flattenArrays(value);
    }
  }
}

export class FacebookPagesConnector extends DataConnector<FacebookAccount, FacebookOAuthProvider> {
  title = 'Facebook Insights';
  logoName = 'facebook/facebook';

  configMainKey = 'page_id';

  lifetimeReporting: any = {
    page: ['date', ['page_id', 'account_id']],
  };
  dateRangeExclusive = new Set(['posts', 'videos']);
  dateRangeInvariant = new Set(['recommendations']);
  tablesPriority = ['pages', 'posts', 'videos'];
  dateRangeSensitive: Dictionary<number> = {
    pages: 90, // There cannot be more than 93 days between since and from.
    pages_lifetime: 90,
    posts: Infinity,
    videos: Infinity,
  };
  onlyLastDay = {pages_lifetime: 3}; // only the day before yesterday have collections data

  overrideQueryDays: Dictionary<number> = {posts: 365, videos: 365};

  dataStudioConfig = {
    sourceNames: ['FACEBOOK_INSIGHTS'],
    appsScriptId: '1sqtIPqQlgKbc41VrQ5g7r7LJjg9tfjLnJXWSEfjP21YrJIO71MovYslF',
    deploymentId: 'AKfycbz9nO9WcFo2ARNg8aU0M6p6ABn-TT86c5ucSJy-a3r02SE6V2jA_y7E',
    templateId: 'e813af71-8b86-414f-a0d5-1e218e64d519',
  };

  reportTypes: FacebookPagesType[] | FacebookInstagramType[] = [
    'page',
    'pages',
    'pages_lifetime',
    'posts',
    'videos',
    'recommendations',
  ];

  fieldsMapper = new FieldsMapper(facebookPagesFieldsLegacyToAPI);

  constructor(type = 'facebook_pages') {
    super(type, new FacebookOAuthProvider());
    this.init();
  }

  async schema(req?: express.Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    schema.forEach(f => {
      if ((f.requestColumn || f.name).endsWith('_unique_day')) {
        // Report pages unique metric live in order to get 1/7/28 days intervals #2795
        f.live = true;
      }
    });

    return schema;
  }

  async getPages(token: Token, fields: string[]): Promise<any[]> {
    return await this.provider.requestSync('me/accounts', token, fields, {limit: 300});
  }

  async getConfigPages(token: Token): Promise<FacebookPage[]> {
    const pages = await this.getPages(token, [
      'page_id',
      'username',
      'name',
      'name_with_location_descriptor',
      'access_token',
      'instagram_business_account',
    ]);

    // Use name_with_location_descriptor if exists
    return pages
      .filter(p => p.access_token) // get only pages that contain page access_token
      .map(p => {
        if (p.name_with_location_descriptor) {
          const p2 = {...p, name: p.name_with_location_descriptor};
          delete p2.name_with_location_descriptor;
          return p2;
        }
        return p;
      });
  }

  getConfigName(account: FacebookAccount, config: any) {
    const pages = account.pages || [];
    const page = pages.find(a => a.id === config[this.configMainKey]);
    if (!page) {
      return super.getConfigName(account, config);
    }

    return this.pageName(page);
  }

  async accountConfig(account: FacebookAccount, isTasker = false): Promise<ConfigItem[]> {
    let pages = account.pages;
    if (isTasker || !pages) {
      // DS config timeout fetching pages https://github.com/AmitMY/pma-auth/issues/1757
      pages = await this.getConfigPages(account.token);
      await accountsService.update(this.provider.id(account), {pages});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Page',
        helpText: 'Select the page account you want to report on',
        options: pages.map(p => ({label: this.pageName(p), value: p.id})),
      },
    ];
  }

  getPageToken(account: FacebookAccount, pageId: string): FacebookPage {
    const relevantPage = (account.pages || []).find(p => p.id === pageId);
    if (!relevantPage) {
      throw new UnrecoverableError("Couldn't find relevant page to query");
    }
    return relevantPage; // We must use the page's token
  }

  async reportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: FacebookPagesReportDataConfig
  ): Promise<DataResponse> {
    const {start, end} = dateRange;
    const today = toShortISO(new Date());

    let token: any;
    if (config.type === 'page') {
      token = account.token;
    } else {
      token = this.getPageToken(account, config.page_id);
    }

    let metrics, fields: string[], insights, extra;
    switch (config.type) {
      case 'page':
        insights = await this.getPages(token, ['page_id', 'followers_count', 'fan_count', 'country_page_likes']);

        insights = insights.map(datum => {
          datum.date = today;

          datum.page_id = datum.id;
          delete datum.id;

          return datum;
        });

        return new DataResponse(insights);
      case 'pages':
      case 'pages_lifetime':
        // Because of timezone issues, we have to do the following:
        const fakeEnd = new Date(end);
        fakeEnd.setDate(fakeEnd.getDate() + 2);

        metrics = subsetFields(pageMetrics[config.type] as string[], this.fieldsMapper.translate(config.fields || []));
        if (metrics.length === 0) {
          return new DataResponse([{page_id: config.page_id, date: toShortISO(end)}]);
        }

        let period = 'day';
        if (config.fields) {
          const isUniqueField = config.fields.some(f => f.endsWith('_unique_day'));
          const isDateField = config.fields.includes(this.dateColumn);
          if (isUniqueField && !isDateField) {
            // #2795
            const dateRangeLength = moment(end).diff(start, 'days') + 1;
            switch (dateRangeLength) {
              case 1:
                break;
              case 7:
                period = 'week';
                break;
              case 28:
                period = 'days_28';
                break;
              default:
                throw new BadRequestError(
                  'Unique metrics can only be requested in 1/7/28 day intervals | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-unique-metrics-can-only-be-requested-in-1-7-28-day-intervals#Solution'
                );
            }
          }
        }

        insights = await this.provider.request(config.page_id + '/insights', token, [], {
          metric: metrics.join(','),
          period,
          since: toShortISO(start),
          until: toShortISO(fakeEnd),
        });

        // no pagination needed for these reports #1605
        const data = this.buildMetricsResponse(insights.data, config.page_id, 'day');

        if (period != 'day') {
          // when total by date range, return only the dateRange end date values (represent 7/28 days back of aggregated data)
          const totals = data.find(d => toShortISO(d.date) === toShortISO(dateRange.end));
          return new DataResponse(totals ? [totals] : []);
        }

        data.push({date: toShortISO(start)}); // Add zero row for start date
        return new DataResponse(data);
      case 'posts':
        metrics = subsetFields(postMetrics.concat(postMetricsReactions), config.fields);
        fields = subsetFields(postFields, config.fields, ['created_time']);

        const isCommentsOrShares =
          !config.fields ||
          config.fields.some(s => s.startsWith('comments')) ||
          config.fields.some(s => s.startsWith('shares'));
        if (isCommentsOrShares) {
          fields.push('comments.limit(0).summary(true)');
          fields.push('shares');
          metrics.push('post_activity_by_action_type');
        }
        const isReactions = !config.fields || config.fields.some(s => s.startsWith('on_post_'));
        if (isReactions) {
          postReactions.forEach(f => fields.push(`reactions.type(${f.toUpperCase()}).limit(0).summary(1).as(${f})`));
          metrics = metrics.concat(postMetricsReactions);
        }
        if (!config.fields || config.fields.some(s => s.startsWith('post_utm_'))) {
          fields.push('attachments{unshimmed_url}');
        }

        // add metrics to fields
        if (metrics.length > 0) {
          metrics = Array.from(new Set(metrics)); // remove duplicates
          fields.push('insights.metric(' + metrics.join(',') + ').period(lifetime)');
        }

        const after = config.page ? config.page.after : undefined; // page must be passed as "after" #3708
        const limit = config.page ? config.page.limit : null; // could split limit during request
        const params = {
          limit: limit ?? 100, // Must not exceed 100!
          since: toShortISO(start),
          until: toShortISO(end),
        };

        const getInsights = async () =>
          await this.provider.request(config.page_id + '/posts', token, fields, params, true, after);

        // For some reason, posts can fail on a single day, sometimes. Try again with another day.
        try {
          insights = await getInsights();
        } catch (e) {
          if (e.message === 'An unknown error has occurred.') {
            if (params.since === params.until) {
              const newStart = new Date(start);
              newStart.setDate(newStart.getDate() - 1);
              params.since = toShortISO(newStart);
              insights = await getInsights();
            } else {
              throw e;
            }
          } else {
            throw e;
          }
        }

        extra = insights.extras;
        insights = insights.data
          .filter(d => d.created_time)
          .map((d: any) => {
            const comments = d.comments ? d.comments.summary.total_count : null;
            if (d.attachments) {
              if (d.attachments.data && d.attachments.data.length > 0) {
                const link: string | undefined = d.attachments.data[0].unshimmed_url;
                if (link) {
                  d.post_utm = this.provider.urlParamsUTM([new url.URLSearchParams(url.parse(link).query as string)]);
                }
              }
              delete d.attachments;
            }

            let dInsights: Dictionary = {};
            if (d.insights) {
              dInsights = this.buildLifetimeInsights(d.insights.data);
              delete d.insights;
            }

            // build "on post" and "on post share" reactions
            const onPostReactions: Dictionary = {};
            const onShareReactions: Dictionary = {};
            if (isReactions) {
              postReactions.forEach(reaction => {
                const onPost = d[reaction] ? d[reaction].summary.total_count : 0;
                onPostReactions[reaction] = onPost;

                const insightsReactionName = postInsightsReactions[reaction]
                  ? postInsightsReactions[reaction]
                  : reaction;
                onShareReactions[reaction] =
                  dInsights[`post_reactions_${insightsReactionName}_total_lifetime`] - onPost;

                delete d[reaction];
              });
            }

            // build "total" and "on post share" comments and shares
            if (isCommentsOrShares) {
              const activities = JSON.parse(dInsights['post_activity_by_action_type_lifetime'] || '{}'); // dInsights could be undefined #3217
              d.comments_total = activities['comment'] || 0;
              d.shares_total = activities['share'] || 0;

              d.comments_on_post_share = d.comments_total - comments;
              d.shares_on_post_share = d.shares_total - (d.shares ? d.shares.count : 0);
            }

            // post targeting
            flattenArrays(d.targeting); // targeting is a complex object that may contain arrays #2511

            d.privacy = d.privacy ? d.privacy.description : null;

            const obj = {
              page_id: config.page_id,
              post_id: d.id,
              date: d.created_time.substr(0, 10),
              ...d,
              ...dInsights,
              comments,
              on_post: onPostReactions,
              on_post_reactions_collection: JSON.stringify(onPostReactions),
              on_post_share: onShareReactions,
              on_post_share_reactions_collection: JSON.stringify(onShareReactions),
            };

            delete obj.id;
            return obj;
          });

        return new DataResponse(insights, extra);

      case 'videos':
        fields = subsetFields(videoFields, config.fields, ['created_time', 'video_insights']);

        if (!config.fields || config.fields.indexOf('comments') > -1) {
          fields.push('comments.limit(0).summary(true)');
        }
        if (!config.fields || config.fields.indexOf('likes') > -1) {
          fields.push('likes.limit(0).summary(true)');
        }

        insights = await this.provider.request(
          config.page_id + '/videos',
          token,
          fields,
          {
            limit: 100, // Must not exceed 100!
            since: toShortISO(start),
            until: toShortISO(end),
            ...config.page,
          },
          true
        );

        extra = insights.extras;
        insights = insights.data.map((d: any) => {
          const comments = d.comments ? d.comments.summary.total_count : null;
          const likes = d.likes ? d.likes.summary.total_count : null;

          let obj = {
            page_id: config.page_id,
            video_id: d.id,
            date: d.created_time.substr(0, 10),
            ...d,
            comments,
            likes,
          };
          if (obj.video_insights) {
            obj = {...obj, ...this.buildLifetimeInsights(d.video_insights.data)};
            delete obj.video_insights;
          }
          delete obj.id;
          return obj;
        });

        return new DataResponse(insights, extra);

      case 'recommendations':
        //https://developers.facebook.com/docs/graph-api/reference/recommendation/
        const request = await this.provider.request(config.page_id + '/ratings', token, recommendationsFields, {
          limit: 300,
          ...config.page,
        });

        const ratings = request.data.map(datum => {
          return {
            review_created_date: toShortISO(new Date(datum.created_time)),
            reviewer_id: datum.reviewer.id,
            reviewer_name: datum.reviewer.name,
            has_review_rating: datum.has_rating,
            has_review: datum.has_review,
            review_recommendation_type: datum.recommendation_type,
            review_text: datum.review_text ?? null,
            review_rating: datum.rating ?? null,
          };
        });

        return new DataResponse(ratings, request.extras);

      default:
        throw new Error('Must supply valid report type');
    }
  }

  async reportQueries(
    account: FacebookAccount,
    dateRange?: DateRange<Date>
  ): Promise<TypedDictionary<ReportDataConfig['type'], Omit<ReportDataConfig, keyof ReportDataConfig>[]>> {
    const tasks: any = await super.reportQueries(account, dateRange);

    if (tasks.pages) {
      // relevant only for facebook pages and not for instagram
      tasks.page = tasks.pages.map((t: any) => ({
        page_id: t.page_id, // report by page id
        account_id: account.id, // #3513
      }));
    }

    return tasks;
  }

  queries(account: FacebookAccount): Dictionary<any[]> {
    const pages = account.pages || [];

    const configs = pages.map(a => ({page_id: a.id}));

    const tasks: Dictionary<Omit<FacebookPagesReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach((t: any) => (tasks[t as FacebookPagesType] = configs));
    tasks.page = [{account_id: account.id} as any];

    return tasks;
  }

  protected buildMetricsResponse(metricsResponse: any[], page_id: string, period: string, offsetTimezone = true) {
    const dates: Dictionary<Dictionary<any>> = {};
    metricsResponse.forEach(metric => {
      metric.values
        .filter(({end_time}: any) => Boolean(end_time))
        .forEach(({value, end_time}: any) => {
          const date = end_time.substr(0, 10);
          if (!(date in dates)) {
            const dateObj = new Date(date);
            if (offsetTimezone) {
              dateObj.setDate(dateObj.getDate() - 1); // Timezone issues
            }
            dates[date] = {page_id, date: dateObj};
          }

          if (['page_positive_feedback_by_type', 'page_positive_feedback_by_type_unique'].indexOf(metric.name) > -1) {
            dates[date][metric.name.replace('_by_type', '') + '_' + period] = Object.keys(value)
              .map(k => value[k])
              .reduce((a, b) => a + b, 0);
          }

          dates[date][this.fieldsMapper.reverseDictionary[metric.name] || metric.name + '_' + period] =
            typeof value === 'object' ? JSON.stringify(value) : value;
        });
    });

    return Object.keys(dates).map(d => dates[d]);
  }

  protected buildLifetimeInsights(insights?: any[]): Dictionary<any> {
    if (!insights) {
      return {};
    }
    const out: Dictionary<any> = {};
    insights.forEach(({name, values, total_value}) => {
      const value = values[0].value;
      out[name + '_lifetime'] = typeof value === 'object' ? JSON.stringify(value) : Math.max(value, 0); // use Math.max because #1959

      if (!name.includes('by') && out[name + '_lifetime'] === '{}') {
        out[name + '_lifetime'] = null;
      }

      if (name === 'post_clicks_by_type') {
        // extract post clicks collection #2322
        out[name + '_link_clicks_lifetime'] = value['link clicks'];
        out[name + '_other_clicks_lifetime'] = value['other clicks'];
      }

      if (total_value) {
        total_value.breakdowns[0].results.forEach((breakdown: any) => {
          out[`${breakdown.dimension_values[0] === 'tap_exit' ? 'exits' : breakdown.dimension_values[0]}_lifetime`] =
            breakdown.value;
        });
      }
    });

    return out;
  }

  private pageName(page: FacebookPage) {
    return page.name;
  }
}
