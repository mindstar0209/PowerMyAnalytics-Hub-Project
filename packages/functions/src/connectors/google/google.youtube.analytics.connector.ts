import {GoogleAPIClient} from './google.helper';
import {googleAuthenticationConfig} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {accountsService} from '../../services';

export type YouTubeType = 'insights';

export interface YouTubeReportDataConfig extends ReportDataConfig {
  type: YouTubeType;
  channel_id: string;
}

export interface YouTubeChannels {
  id: string;
  name: string;
  uploads_id: string;
}

export class YouTubeConnector extends DataConnector<GoogleAccount, GoogleOAuthProvider, YouTubeReportDataConfig> {
  title = 'Youtube Analytics';
  logoName = 'google/google_youtube';

  configMainKey = 'channel_id';

  dontFetch = new Set<YouTubeType>(['insights']);

  dataStudioConfig = {
    appsScriptId: '1arM6G4GIzi09W-9MFUqzdknnv4p8rb5ikbzBzhTSqV3tAlwz-s6AoAc3',
    deploymentId: 'AKfycbxcrkZ2cTSyibuSR0zFqNVGtQvVy_X7K0Oc1OoM1nZNJLh_VkJT07JTnJ7br4_bTPE',
    templateId: '9e2de023-c6ea-4a83-91fe-59cc1022d3a6' // TODO
  };

  reportTypes: YouTubeType[] = ['insights'];

  constructor() {
    super('google_youtube', new GoogleOAuthProvider());
    this.init();
  }

  async accounts(token: Token): Promise<YouTubeChannels[]> {
    const client = new GoogleAPIClient(googleAuthenticationConfig.api.youtube);
    const accounts = (await client.request('channels?mine=true&part=contentDetails,snippet', token)).items || [];

    return accounts.map((channel: any) => {
      return {
        id: channel.id,
        name: channel.snippet.title,
        uploads_id: channel.contentDetails.relatedPlaylists.uploads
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
    if (account.token.scope.indexOf('https://www.googleapis.com/auth/youtube') === -1)  {
      throw new BadRequestError('This Google account is missing YouTube Analytics permissions. Please go to https://hub.powermyanalytics.com/organizations/?provider=google and "Add Account" again.');
    }

    const accounts = await this.accounts(account.token);
    await accountsService.update(this.provider.id(account), {youTubeAccounts: accounts});


    return [{
      type: 'SELECT_MULTIPLE',
      name: this.configMainKey,
      displayName: 'Channel',
      helpText: 'Select the channel you want to report on',
      options: accounts.map(a => ({label: this.accountName(a), value: a.id}))
    }];
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: YouTubeReportDataConfig): Promise<DataResponse> {
    if (!account.youTubeAccounts) {
      throw new BadRequestError('Account has no YouTube channel');
    }

    const youTubeChannels = account.youTubeAccounts.find(a => a.id === config.channel_id);
    if (!youTubeChannels) {
      throw new BadRequestError('Channel not found');
    }
    //
    // let res: any, report: any[];
    // const start = toShortISO(dateRange.start);
    // const end = toShortISO(dateRange.end);
    //
    // switch (config.type) {
    //   case 'insights':  // live only
    //     const requestDimensions = subsetFields(GoogleAnalyticsFields['dimensions'], config.fields);
    //     const requestMetrics = subsetFields(GoogleAnalyticsFields['metrics'], config.fields);
    //     const rateMetrics = subsetFields(GoogleAnalyticsRateMetrics, config.fields);
    //
    //     const query = {
    //       'reportRequests': [{
    //         'viewId': `${config.view_id}`,
    //         'pageSize': 100000,
    //         'dateRanges': [{'startDate': `${start}`, 'endDate': `${end}`}],
    //         'dimensions': requestDimensions.map((d: string) => ({name: 'ga:' + d})),
    //         'metrics': requestMetrics.concat(rateMetrics).map((m: string) => ({expression: 'ga:' + m}))
    //       }]
    //     };
    //
    //     const client = new GoogleAPIClient(googleAuthenticationConfig.api.analytics.report);
    //     res = await client.request('reports:batchGet', account.token, query, 'POST');
    //
    //     // Figure out response dimensions and metrics
    //     const responseFields = res.reports[0].columnHeader;
    //     const responseDimensions = responseFields.dimensions ? responseFields.dimensions.map((d: string) => d.substr(3)) : [];
    //     const responseMetrics = responseFields.metricHeader.metricHeaderEntries.map((m: any) => m.name.substr(3));
    //
    //     const responseData = res.reports[0].data.rows || [];
    //
    //     report = responseData.map((datum: any) => {
    //       const result: Dictionary = {};
    //       responseDimensions.forEach((d: any, i: any) => result[d] = datum.dimensions[i]);
    //       responseMetrics.forEach((m: any, i: any) => result[m] = datum.metrics[0].values[i]);
    //
    //       if (result.date) {
    //         result.date = result.date.slice(0, 4) + '-' + result.date.slice(4, 6) + '-' + result.date.slice(6, 8);
    //       }
    //
    //       rateMetrics.forEach(m => {
    //         if (m in result) {
    //           result[m] /= 100;
    //         }
    //       });
    //
    //       return result;
    //     });

    return new DataResponse([]);

    // default:
    //   throw new Error('Must supply type');
    // }
  }

  queries(account: GoogleAccount) {
    const accounts = account.youTubeAccounts || [];

    const configs = accounts.map(a => ({channel_id: a.id}));

    const tasks: Dictionary<Omit<YouTubeReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private accountName(account: YouTubeChannels) {
    return `${account.name} (${account.id})`;
  }
}
