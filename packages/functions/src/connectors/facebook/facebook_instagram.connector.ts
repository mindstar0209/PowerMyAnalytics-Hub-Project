import {ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {ConfigItem} from '../../../../shared/types/connector';
import {FacebookAccount} from './facebook.oauth';
import {BadRequestError} from '../../utils/errors/errors';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {
  facebookInstagramFieldsV18Api,
  instagramFields,
  instagramMetrics,
  instagramRequiredFields,
} from './facebook.config';
import {dayTime, toShortISO, yearTime} from '../../../../shared/utils/date/date';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {FacebookPagesConnector, FacebookPagesReportDataConfig} from './facebook_pages.connector';
import {DataResponse} from '../base/data-response/data-response';
import {cacheImage, Environment, environment} from '../../firebase';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';

export type FacebookInstagramType =
  | 'media'
  | 'media_insights'
  | 'stories'
  | 'account_lifetime'
  | 'account_daily'
  | 'account_followers_daily'
  | 'hashtags';

export interface FacebookInstagramReportDataConfig extends Omit<FacebookPagesReportDataConfig, 'type'> {
  type: FacebookInstagramType;
  hashtag?: string;
}

export class FacebookInstagramConnector extends FacebookPagesConnector {
  title = 'Instagram Insights';
  wwwConnectorId = 'instagram-insights';

  logoName = 'instagram/instagram';
  color = {base: '#E1306C', contrast: 'white', iconColors: ['#515BD4', '#8134AF', '#DD2A7B', '#FEDA77', '#F58529']};

  noOverride = new Set(['stories']);
  dontFetch = new Set(['hashtags']);

  lifetimeReporting: any = {
    account_lifetime: [this.dateColumn, [this.configMainKey]],
    stories: [this.dateColumn, ['media_id']], // Only show a story once
  };

  dateRangeSensitive = {media: Infinity, media_insights: Infinity, account_daily: 30, account_followers_daily: 30};
  dateRangeExclusive = new Set<FacebookInstagramType>(['account_daily', 'account_followers_daily']);
  overrideQueryDays = {media: 365, media_insights: 365};

  tablesPriority = [
    'account_daily',
    'account_followers_daily',
    'account_lifetime',
    'media',
    'media_insights',
    'stories',
    'hashtags',
  ];

  tablesJoin = {
    account_daily: {
      account_followers_daily: {
        isUnique: true,
        keys: ['page_id', 'date'],
      },
    },
    media: {
      media_insights: {
        isUnique: true,
        keys: ['media_id'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['INSTAGRAM'],
    appsScriptId: '13U-PGM6CuGsl5ib6h-Fo7YwB1eW--wS-xWp9pjt56VN7JvTll-13-T67',
    deploymentId: 'AKfycby-ydSIUIGX0O5gbU7Y0qbdG43B7F7XgRju8YVYz9_uNPHOjcmiSQ7uDH_76l3rY4gy',
    templateId: '01c347d9-ff96-4124-bd8b-1ce778635a1a',
  };

  reportTypes: FacebookInstagramType[] = [
    'media',
    'media_insights',
    'stories',
    'account_lifetime',
    'account_daily',
    'account_followers_daily',
    'hashtags',
  ];

  fieldsMapper = new FieldsMapper(facebookInstagramFieldsV18Api);

  constructor() {
    super('facebook_instagram');
    this.init();

    this.reportTypes.forEach(t => {
      this.noQueriesCustomErrors[t] =
        'This Instagram account is not connected to a Facebook Page. See the following article for how to resolve this error: https://help.instagram.com/399237934150902';
    });

    // request stories every hour
    for (let i = 1; i < 24; i++) {
      this.taskTimes[i * 60] = new Set(['stories']);
    }
  }

  info(account: FacebookAccount) {
    const info = super.info(account);
    const instagramInfo: ConfigItem[] = [
      {
        type: 'INFO',
        name: 'info',
        displayName:
          'Note: If you do not see your Instagram account in the list, or the list is blank, please confirm you have linked your Instagram account to the Facebook page by following this guide: https://help.instagram.com/399237934150902',
      },
    ];

    return info.concat(instagramInfo);
  }

  async accountConfig(account: FacebookAccount): Promise<ConfigItem[]> {
    const config = await super.accountConfig(account);

    if (environment === Environment.staging) {
      return config.concat([
        {
          type: 'TEXTINPUT',
          name: 'hashtag',
          displayName: 'Hashtag Search',
          helpText: 'What Hashtag would you like to report on?',
        },
      ]);
    }

    return config;
  }

  async reportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: {type: string; page_id: string; page?: any; hashtag?: string; fields?: string[]}
  ): Promise<DataResponse> {
    let start = dateRange.start;
    const end = dateRange.end;

    const token = this.getPageToken(account, config.page_id);

    const businessAccountId = token.instagram_business_account ? token.instagram_business_account.id : null;
    if (!businessAccountId) {
      throw new BadRequestError('This page is not associated with an Instagram Business Account');
    }

    // Hashtags
    if (config.type === 'hashtags') {
      if (!config.hashtag) {
        return new DataResponse([]);
      }

      return await this.provider.request('ig_hashtag_search', token, [], {
        user_id: businessAccountId,
        q: config.hashtag,
      });
    }

    let fields: string[] = [],
      metrics: string[],
      endPoint = '';

    const otherParams: Dictionary<any> = {
      limit: (config.page && config.page.limit) || 100, // Must not exceed 100!
    };

    switch (config.type) {
      case 'media':
      case 'media_insights':
      case 'stories':
        metrics = subsetFields(instagramMetrics[config.type], config.fields);

        let requiredFields = ['timestamp'];
        requiredFields =
          config.type in instagramRequiredFields
            ? requiredFields.concat(instagramRequiredFields[config.type])
            : requiredFields;
        fields = subsetFields(instagramFields[config.type], config.fields, requiredFields);

        if (fields.indexOf('thumbnail_url') > -1 && fields.indexOf('media_url') === -1) {
          fields.push('media_url');
        }

        if (metrics.length > 0) {
          fields.push(`insights.metric(${metrics.join(',')}).period(lifetime)`);
        }

        endPoint = config.type === 'media_insights' ? 'media' : config.type;
        break;

      case 'account_lifetime':
        fields = subsetFields(instagramFields.account, config.fields);
        metrics = subsetFields(Object.keys(instagramMetrics.account_lifetime), config.fields);
        break;

      case 'account_daily':
      case 'account_followers_daily':
        endPoint = 'insights';
        metrics = subsetFields(instagramMetrics[config.type], config.fields);
        if (metrics.length === 0) {
          metrics = [instagramMetrics[config.type][0]]; // (#100) For field 'insights': The parameter metric is required
        }

        if (config.type === 'account_daily') {
          // (#100) since param is not valid. Metrics data is available for the last 2 years
          const earliest = new Date(Date.now() - 2 * yearTime + dayTime);
          if (start < earliest) {
            start = earliest;
          }
          if (start > end) {
            return new DataResponse([]);
          }
        }

        if (config.type === 'account_followers_daily') {
          // (#100) (follower_count) metric only supports querying data for the last 30 days excluding the current day
          // can fetch daily only 30 days back from today (also missing today and yesterday data, return zeros)
          const earliest = new Date(Date.now() - 30 * dayTime);
          if (start < earliest) {
            start = earliest;
          }
          if (start > end) {
            return new DataResponse([]);
          }
        }

        otherParams.metric = metrics.join(',');
        otherParams.period = 'day';
        break;

      default:
        throw new Error('Must supply valid report type');
    }

    otherParams.since = toShortISO(start);
    otherParams.until = toShortISO(end);

    const exclusive = this.dateRangeExclusive.has(config.type);
    const afterDate = config.type === 'media' || config.type === 'media_insights' ? 'timestamp' : undefined;
    const after = (config.page && config.page.after) || undefined;
    const demographics: string[] = [];
    if (config.type === 'account_lifetime' && metrics.length > 0) {
      metrics.forEach((item: string) => {
        if (item in instagramMetrics.account_lifetime) {
          const breakdownValues: string[] = instagramMetrics.account_lifetime[item].split(',');
          demographics.push(
            `insights.metric(follower_demographics).metric_type(total_value).breakdown(${breakdownValues.join(
              ','
            )}).period(lifetime)`
          );
        }
      });
    }
    let demographicData = [];
    if (config.type === 'account_lifetime') {
      const follower_demographics = await Promise.all(
        demographics.map(async r => {
          return await this.provider.request(
            businessAccountId + '/' + endPoint,
            account.token,
            [r],
            otherParams,
            exclusive,
            after,
            afterDate
          );
        })
      );
      // #4368 if account has less than 100 followers, request will return dataResponse without insights and only with account id
      demographicData = follower_demographics
        .filter((f: any) => f.data.insights !== undefined)
        .map(f => (f.data as any).insights.data[0].total_value.breakdowns[0]);
    }
    const insights = await this.provider.request(
      businessAccountId + '/' + endPoint,
      account.token,
      fields,
      otherParams,
      exclusive,
      after,
      afterDate
    ); // must use account token (not page token) #3147

    // (#4193) deprecation of fields exits,taps_forward,taps_back
    let navigationInsightsData: Dictionary = {};

    if (config.type === 'stories' && subsetFields(instagramMetrics['stories_breakdown'], config.fields).length > 0) {
      const navigationFields = ['insights.metric(navigation).period(lifetime).breakdown(story_navigation_action_type)']; // (#4384) metric navigation should not be combined with others
      const navigationInsights = await this.provider.request(
        businessAccountId + '/' + endPoint,
        account.token,
        navigationFields,
        otherParams,
        exclusive,
        after,
        afterDate
      );

      navigationInsightsData = Object.fromEntries(
        navigationInsights.data.map((d: any) => [d.id, this.buildNavigationInsightsData(d.insights.data)])
      );
    }

    switch (config.type) {
      case 'media':
      case 'media_insights':
      case 'stories':
        let insightsData = insights.data.map((d: any) => {
          let obj = {
            page_id: config.page_id,
            media_id: d.id,
            date: d.timestamp,
            ...d,
            thumbnail_url: d.thumbnail_url ? d.thumbnail_url : d.media_url,
          };
          if (obj.insights) {
            obj = {...obj, ...this.buildLifetimeInsights(d.insights.data), ...navigationInsightsData[d.id]};
            delete obj.insights;
          }
          delete obj.id;

          return obj;
        });
        insightsData = this.fieldsMapper.buildData(insightsData);
        switch (config.type) {
          case 'media_insights':
            // Get Video media type metric video_views #538
            await Promise.all(
              insightsData
                .filter(d => d.media_type === 'VIDEO' && d.media_product_type !== 'REELS')
                .map(async d => {
                  const videoInsights = await this.provider.request(d.media_id + '/insights', account.token, [], {
                    metric: 'video_views',
                  });
                  d.video_views_lifetime = this.buildLifetimeInsights(videoInsights.data).video_views_lifetime;
                })
            );

            break;
          case 'stories':
            // Save stories thumbnail URL in cache
            await Promise.all(
              insightsData
                .filter(d => d.thumbnail_url)
                .map(async d => {
                  d.thumbnail_url = await cacheImage(d.thumbnail_url, `instagram/stories/${d.media_id}.jpeg`);
                })
            );

            // add story_id for formula field num_of_stories
            insightsData.forEach(d => (d.story_id = d.media_id));
            break;
        }

        return new DataResponse(insightsData, insights.extras);

      case 'account_lifetime':
        const today = toShortISO(new Date());
        const accountData = insights.data as any;

        delete accountData.id;
        let insightMetrics = {};
        if (demographicData.length > 0) {
          insightMetrics = this.buildLDemographicData(demographicData);
        }
        // insightsMetrics might be empty, depend on demographicData which might be empty array if account has less than 100 followers #4368
        return new DataResponse([
          {
            page_id: config.page_id,
            date: today,
            ...accountData,
            ...insightMetrics,
          },
        ]);

      case 'account_daily':
      case 'account_followers_daily':
        const dailyData = this.buildMetricsResponse(insights.data, config.page_id, 'day', false);
        return new DataResponse(dailyData, insights.extras);
    }
  }

  buildNavigationInsightsData(insights?: any[]): Dictionary<any> {
    if (!insights) {
      return {};
    }
    const out: Dictionary<any> = {};
    insights.forEach(({total_value}) => {
      if (total_value) {
        total_value.breakdowns[0].results.forEach((breakdown: any) => {
          out[`${breakdown.dimension_values[0]}_lifetime`] = breakdown.value;
        });
      }
    });
    return out;
  }

  buildLDemographicData(insights?: any[]): Dictionary<any> {
    if (!insights) {
      return {};
    }
    const out: Dictionary = {};
    for (const insight of insights) {
      const mapped: Dictionary = {};

      for (const datum of insight.results) {
        const key =
          datum.dimension_values.length > 1
            ? `${datum.dimension_values[1]}.${datum.dimension_values[0]}`
            : datum.dimension_values[0];

        mapped[key] = datum.value;
      }

      const dimensionKey = insight.dimension_keys.join('_');
      out[`audience_${dimensionKey}_lifetime`] = JSON.stringify(mapped);
    }

    return out;
  }

  queries(account: FacebookAccount): Dictionary<any[]> {
    const pages = account.pages || [];

    const configs = pages.filter(p => p.instagram_business_account).map(p => ({page_id: p.id}));

    const tasks: Dictionary<Omit<FacebookInstagramReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
