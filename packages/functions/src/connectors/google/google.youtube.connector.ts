import {YouTubeFields, YouTubeTrafficSourceType, YouTubeVideoCategories} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {BadRequestError, CodedError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {accountsService} from '../../services';
import {toShortISO} from '../../../../shared/utils/date/date';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import fetch from 'node-fetch';
import {Request} from 'express';

export type YouTubeType = 'insights' | 'videos' | 'channel';

export interface GoogleYouTubeReportDataConfig extends ReportDataConfig {
  type: YouTubeType;
  channel_id: string;
  page?: {pageToken: string};
}

export interface YouTubeChannel {
  id: string;
  name: string;
  uploads_id: string;
}

export class GoogleYouTubeConnector extends DataConnector<
  GoogleAccount,
  GoogleOAuthProvider,
  GoogleYouTubeReportDataConfig
> {
  title = 'Youtube Analytics';
  wwwConnectorId = 'youtube';

  logoName = 'google/google_youtube';

  configMainKey = 'channel_id';
  dateColumn = 'day';
  dateRangeInvariant = new Set<YouTubeType>(['videos']);
  dateRangeSensitive = {insights: 180};
  lifetimeReporting: any = {
    channel: [this.dateColumn, [this.configMainKey]],
  };

  dontFetch: any = new Set<YouTubeType>(['insights']);

  tablesJoin = {
    insights: {
      videos: {
        isUnique: true,
        keys: ['video'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['YOUTUBE_ANALYTICS'],
    appsScriptId: '1arM6G4GIzi09W-9MFUqzdknnv4p8rb5ikbzBzhTSqV3tAlwz-s6AoAc3',
    deploymentId: 'AKfycbxcrkZ2cTSyibuSR0zFqNVGtQvVy_X7K0Oc1OoM1nZNJLh_VkJT07JTnJ7br4_bTPE',
    templateId: 'a98042b0-0e74-4e6a-a69e-389a7a28c313',
  };

  reportTypes: YouTubeType[] = ['insights', 'videos', 'channel'];

  constructor() {
    super('google_youtube', new GoogleOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    schema.forEach(field => {
      // TODO remove after fixing issue #2078
      if (field.tables.includes('videos') && field.tables.length === 1) {
        field.dependencies = field.dependencies
          ? field.dependencies.includes('videos')
            ? field.dependencies
            : field.dependencies.concat(['video'])
          : ['video'];
      }
    });

    return schema;
  }

  async accounts(token: Token): Promise<YouTubeChannel[]> {
    const path = this.provider.config.api.youtube.data;
    const accounts =
      (
        await this.request(path + 'channels', token, {
          mine: true,
          part: 'contentDetails,snippet',
        })
      ).data.items || [];

    return accounts.map((channel: any) => {
      return {
        id: channel.id,
        name: channel.snippet.title,
        uploads_id: channel.contentDetails.relatedPlaylists.uploads,
      };
    });
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.youTubeAccounts || [];
    const youTubeAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!youTubeAccount) {
      return super.getConfigName(account, config);
    }

    return this.accountName(youTubeAccount);
  }

  async accountConfig(account: GoogleAccount, isTasker = false): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    let accounts = account.youTubeAccounts;
    if (isTasker || !accounts) {
      accounts = await this.accounts(account.token);
      await accountsService.update(this.provider.id(account), {youTubeAccounts: accounts});
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Channel',
        helpText: 'Select the channel you want to report on',
        options: accounts.map(a => ({label: this.accountName(a), value: a.id})),
      },
    ];
  }

  async request(path: string, token: Token, otherParams: any = {}): Promise<any> {
    const url = path + '?' + new URLSearchParams(otherParams);

    console.info('Requesting YouTube', {url, token: token.access_token, otherParams});

    const res = await fetch(url, {headers: {authorization: 'Bearer ' + token.access_token}});
    const json = await res.json();

    if ('error' in json) {
      console.log('Errored in', url);
      if (JSON.stringify(json).indexOf('The query is not supported') !== -1) {
        throw new BadRequestError('Invalid combination of metrics and dimensions.');
      }
      if (
        JSON.stringify(json).indexOf(
          `Date range (${otherParams.startDate}) in field parameters.start-date does not align to chosen date dimension.`
        ) !== -1 ||
        JSON.stringify(json).indexOf(
          `Date range (${otherParams.endDate}) in field parameters.end-date does not align to chosen date dimension.`
        ) !== -1
      ) {
        throw new BadRequestError(
          'When a month dimension is requested, the day of the start and end date should be the start of the month.'
        );
      }

      console.error(json.error);
      throw new CodedError(json.error.code, json.error.message);
    }

    // pagination
    const extras = [];
    if ('nextPageToken' in json) {
      console.log('In pagination');
      extras.push(new PaginationComplexResponse({pageToken: json.nextPageToken}));
    }
    return new DataResponse(json, extras);
  }

  convertDurationToSeconds(duration: any) {
    const regex = new RegExp(/\d+/g);
    const [seconds = 0, minutes = 0, hours = 0, days = 0] = duration.match(regex).reverse();
    return Number(days) * 24 * 60 * 60 + Number(hours) * 60 * 60 + Number(minutes) * 60 + Number(seconds);
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleYouTubeReportDataConfig
  ): Promise<DataResponse> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    if (!account.youTubeAccounts) {
      throw new BadRequestError('Account has no YouTube channel');
    }

    const youTubeChannel = account.youTubeAccounts.find(a => a.id === config.channel_id);
    if (!youTubeChannel) {
      throw new BadRequestError('Channel not found');
    }

    let res: any,
      report: any[] = [],
      path;
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    switch (config.type) {
      case 'videos':
        path = this.provider.config.api.youtube.data;
        const videosReq = await this.request(path + 'playlistItems', account.token, {
          part: 'status,contentDetails',
          maxResults: 50,
          playlist_id: youTubeChannel.uploads_id,
          ...config.page,
        });
        const videosRes = videosReq.data.items || [];

        // filter out the private and unlisted videos, return only the public videos
        // search endpoint too expensive 100 units per request
        const videoIds = videosRes
          .filter((datum: any) => datum.status.privacyStatus === 'public')
          .map((datum: any) => datum.contentDetails.videoId);

        if (videoIds.length) {
          const videosDetailsReq = await this.request(path + 'videos', account.token, {
            part: 'contentDetails,snippet,statistics,status',
            id: videoIds,
          });
          const videosDetailsRes = videosDetailsReq.data.items || [];

          report = videosDetailsRes.map((datum: any) => ({
            video: datum.id,
            publishedAt: datum.snippet.publishedAt,
            channel_name: datum.snippet.channelTitle,
            title: datum.snippet.title,
            description: datum.snippet.description,
            thumbnails: datum.snippet.thumbnails.default.url,
            tags: datum.snippet.tags ? datum.snippet.tags.join(',') : null,
            videoCategory: YouTubeVideoCategories[datum.snippet.categoryId],
            liveBroadcastContent: datum.snippet.liveBroadcastContent,
            video_url: 'https://www.youtube.com/watch?v=' + datum.id,
            duration: this.convertDurationToSeconds(datum.contentDetails.duration), // convert this structure PT8M37S to seconds
            definition: datum.contentDetails.definition,
            privacyStatus: datum.status.privacyStatus,
            lifetime: datum.statistics,
          }));
        }

        return new DataResponse(report, videosReq.extras);

      case 'channel':
        path = this.provider.config.api.youtube.data;
        res =
          (
            await this.request(path + 'channels', account.token, {
              mine: true,
              part: 'statistics',
              maxResults: 50,
            })
          ).data.items || [];

        report = res.map((datum: any) => ({
          day: toShortISO(new Date()),
          channel_id: datum.id,
          channel_lifetime: datum.statistics,
        }));

        const channelReport = report.find(a => a.channel_id === config.channel_id);
        if (!channelReport) {
          throw new Error('Channel report not found, maybe should apply pagination');
        }

        return new DataResponse([channelReport]);

      case 'insights':
        if (!config.fields) {
          // live only ToS Violations #4074
          return new DataResponse([]);
        }

        let requestDimensions: string[] = [],
          percentageMetrics: string[] = [];
        let requestMetrics: string[] = Array.from(YouTubeFields['metrics']);

        const earningMetrics: string[] = subsetFields(YouTubeFields['earning'], config.fields);
        if (earningMetrics.length > 0) {
          // check to see if the client selected one of the earning metrics to verify the scopes
          this.provider.verifyScopes(account, 'other_google_youtube', this.wwwConnectorId, this.title);
        }

        requestDimensions = subsetFields(YouTubeFields['dimensions'], config.fields);
        percentageMetrics = subsetFields(YouTubeFields['percentage'], config.fields);
        requestMetrics = subsetFields(requestMetrics, config.fields).concat(percentageMetrics).concat(earningMetrics); // viewerPercentage dont fetch with day dimension

        path = this.provider.config.api.youtube.analytics;
        res = await this.request(path + 'reports', account.token, {
          ids: `channel==${config.channel_id}`,
          dimensions: requestDimensions,
          metrics: requestMetrics,
          startDate: start,
          endDate: end,
          sort: `-${requestMetrics[0]}`,
          maxResults: 200,
        });

        const responseFields: string[] = res.data.columnHeaders.map((f: any) => f.name);

        const responseData = res.data.rows || [];
        report = responseData.map((datum: any) => {
          const result: Dictionary = {};
          responseFields.forEach((f: any, i: any) => (result[f] = datum[i]));
          result['day'] = result['day'] || start;

          percentageMetrics.map(m => {
            result[m] /= 100;
          });

          if (result.month) {
            result.month = result.month.split('-').join('');
          }

          if (result.insightTrafficSourceType) {
            result['insightTrafficSourceType'] = YouTubeTrafficSourceType[result['insightTrafficSourceType']];
          }

          return result;
        });

        return new DataResponse(report);

      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: GoogleAccount) {
    const accounts = account.youTubeAccounts || [];
    const configs = accounts.map(a => ({channel_id: a.id}));

    const tasks: Dictionary<Omit<GoogleYouTubeReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private accountName(account: YouTubeChannel) {
    return `${account.name} (${account.id})`;
  }
}
