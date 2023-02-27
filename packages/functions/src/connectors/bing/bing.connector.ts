import * as soap from 'soap';
import {
  bingAuthenticationConfig,
  bingDimensionsReportTypeName,
  bingReportTypeName,
  bingReportTypes,
  bingReportTypesRequiredFields,
  bingRequestOptions,
  performanceStatisticsFields,
  removeWhenUsePerformanceStatisticsFields,
  urlVariables,
  utmDefault,
  utmFields,
  utmMapping,
} from './bing.config';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {BingAccount, MicrosoftOAuthProvider} from './bing.oauth';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import * as url from 'url';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';
import {DataConnectorReport, ReportRequestParams} from '../base/report/base.report';
import {dayTime} from '../../../../shared/utils/date/date';
import {accountsService} from '../../services';
import * as express from 'express';

export type BingType =
  | 'account'
  | 'search'
  | 'campaigns'
  | 'adgroups'
  | 'keywords'
  | 'ads'
  | 'goals'
  | 'products'
  | 'adextension'
  | 'dsa'
  | 'demographics'
  | 'demographics_professional'
  | 'geographic'
  | 'competition'
  | 'campaigns_dimensions'
  | 'adgroups_dimensions'
  | 'ads_dimensions'
  | 'keywords_dimensions';

export interface BingReportDataConfig extends ReportDataConfig {
  type: BingType;
  account: string;
}

export interface BingSubAccount {
  Id: string;
  Name: string;
  Number: string;
  AccountLifeCycleStatus: 'Active' | string;
  timezone: string;
  autoTagType: 'Inactive' | 'Preserve' | 'Replace';
}

const campaignsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['CampaignId'],
};

const adgroupsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['AdGroupId'],
  extra: {
    campaigns_dimensions: campaignsDimensionsJoin,
  },
};

const adDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['AdId'],
  extra: {
    adgroups_dimensions: adgroupsDimensionsJoin,
  },
};

const keywordsDimensionsJoin = {
  canUseQuery: true,
  isUnique: true,
  keys: ['KeywordId'],
};

export class BingConnector extends DataConnector<BingAccount, MicrosoftOAuthProvider> {
  wwwConnectorId = 'microsoft-advertising';

  configMainKey = 'account';
  dateColumn = 'TimePeriod';

  isCurrencySupported = true;

  dontFetch = new Set(['demographics', 'demographics_professional', 'geographic', 'competition']);
  dateRangeInvariant = new Set<BingType>([
    'campaigns_dimensions',
    'adgroups_dimensions',
    'ads_dimensions',
    'keywords_dimensions',
  ]);
  tablesPriority = [
    'account',
    'campaigns',
    'adgroups',
    'ads',
    'keywords',
    'search',
    'goals',
    'products',
    'adextension',
    'dsa',
    'demographics',
    'demographics_professional',
    'geographic',
    'competition',
    'keywords_dimensions',
    'ads_dimensions',
    'adgroups_dimensions',
    'campaigns_dimensions',
  ];
  tablesJoin = {
    campaigns: {
      campaigns_dimensions: campaignsDimensionsJoin,
    },
    adgroups: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
    },
    ads: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      ads_dimensions: adDimensionsJoin,
    },
    keywords: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      ads_dimensions: adDimensionsJoin,
      keywords_dimensions: keywordsDimensionsJoin,
    },
    search: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      ads_dimensions: adDimensionsJoin,
      keywords_dimensions: keywordsDimensionsJoin,
    },
    goals: {
      campaigns: {
        canUseQuery: true,
        isUnique: true,
        keys: ['CampaignId'],
        extra: {
          campaigns_dimensions: campaignsDimensionsJoin,
        },
      },
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      keywords_dimensions: keywordsDimensionsJoin,
    },
    products: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      ads_dimensions: adDimensionsJoin,
    },
    adextension: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
      ads_dimensions: adDimensionsJoin,
    },
    dsa: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
    },
    demographics: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
    },
    demographics_professional: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
    },
    geographic: {
      campaigns_dimensions: campaignsDimensionsJoin,
      adgroups_dimensions: adgroupsDimensionsJoin,
    },
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['DestinationUrl_utm_source'],
    medium: ['DestinationUrl_utm_medium'],
    campaign: ['DestinationUrl_utm_campaign', 'CampaignName'],
    adContent: ['DestinationUrl_utm_content', 'AdGroupName'],
    keyword: ['DestinationUrl_utm_term', 'Keyword'],
    adMatchedQuery: ['SearchQuery'],
    adDestinationUrl: ['DestinationUrl'], //, 'FinalUrl'],
    adCost: ['Spend'],
    adClicks: ['Clicks'],
    impressions: ['Impressions'],
  };

  dataStudioConfig = {
    sourceNames: ['MICROSOFT_ADS'],
    appsScriptId: '1fYqo6gOzy8Vi6ukB0i-fDivxnxtUMG9c-NrOHRMvNcP2JVkLSyctcjXI',
    deploymentId: 'AKfycbxyQIOsJTY3AmVg2dsDjcg7l0X68d18s_c3_eiB6otK9lHY6136aVYgreFRigSM1ZE',
    templateId: '1ep5p9Iq-oP3bB1NmFXgAVSwtAAhq1TeP',
  };

  reportTypes: string[] = Object.keys(bingReportTypeName);

  // fieldsMapper = new FieldsMapper(bingFieldsLegacyToAPI); // TODO: use it in reports

  constructor() {
    super('bing', new MicrosoftOAuthProvider());
    this.init();
  }

  async schema(req?: express.Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    // Create a dictionary
    const schemaDict: Dictionary<SchemaItem> = {};
    schema.forEach(item => (schemaDict[item.name] = item));

    // add UTM dependencies - for fixing UTM variables in formatReportData #2674
    Object.entries(utmMapping).forEach(([key, value]) => {
      schemaDict[key].dependencies = [value, this.configMainKey];
    });

    return Object.values(schemaDict);
  }

  async getAccountsReq(client: soap.Client, body: Dictionary = {}) {
    return client.GetAccountsInfoAsync({...body, OnlyParentAccounts: false}, bingRequestOptions);
  }

  async getAccounts(account: BingAccount): Promise<BingSubAccount[]> {
    console.info('getAccounts', account.token.access_token);

    const client: soap.Client = await soap.createClientAsync(bingAuthenticationConfig.api.customer);
    client.addSoapHeader({
      'tns:AuthenticationToken': account.token.access_token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
    });

    let result;
    try {
      result = await this.getAccountsReq(client);
    } catch (e) {
      const serializedError = JSON.stringify(e);
      console.error(serializedError);
      const authErrors = ['Authentication failed. Either supplied credentials are invalid or the account is inactive'];

      for (const error of authErrors) {
        if (serializedError.indexOf(error) > -1) {
          throw new AuthorizationError(error);
        }
      }

      // re-send with optional parameter CustomerId solved this error #2778 (do not send for all clients, it loss the "Manager Accounts" #2925)
      if (serializedError.indexOf('The specified customer life cycle status is invalid or not supported.') > -1) {
        result = await this.getAccountsReq(client, {CustomerId: account.CustomerId});
      } else throw new Error('Could not get Bing config');
    }

    const accounts = result[0].AccountsInfo.AccountInfo.filter((a: BingSubAccount) => Boolean(a.Id)); // Some accounts have no ID

    return await Promise.all(
      accounts.map(async (a: BingSubAccount) => {
        const res = await client.GetAccountAsync({AccountId: a.Id}, bingRequestOptions);
        const account = res[0].Account;

        a.timezone = account.TimeZone;
        a.autoTagType = account.AutoTagType || 'Inactive'; // #2873

        return a;
      })
    );
  }

  async accountConfig(account: BingAccount): Promise<ConfigItem[]> {
    const activeAccounts: BingSubAccount[] = account.activeAccounts || [];
    try {
      const accounts = await this.getAccounts(account);
      await accountsService.update(this.provider.id(account), {activeAccounts: accounts});
    } catch (e) {
      if (!account.activeAccounts) {
        throw e;
      }
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'account',
        displayName: 'Accounts',
        helpText: 'Select the accounts you want to report on',
        options: activeAccounts.map(a => ({label: this.adAccountName(a), value: a.Id})),
      },
    ];
  }

  getConfigName(account: BingAccount, config: any) {
    const accounts = account.activeAccounts || [];
    const adAccount = accounts.find(a => a.Id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  // Create a report with bing
  async requestReport(
    token: Token,
    accountId: string,
    reportStart: Date,
    reportEnd: Date,
    reportType = 'SearchQueryPerformanceReport',
    fields?: string[]
  ) {
    let start = reportStart;
    let end = reportEnd;
    let actualReportType = reportType; // case performance report
    const isDimensionsReport = Boolean(bingDimensionsReportTypeName[reportType]);
    if (isDimensionsReport) {
      actualReportType = bingDimensionsReportTypeName[reportType]; // case dimensions report
      start = new Date('1970-01-01');
      end = new Date();
    }
    console.info('requestReport', token.access_token, actualReportType, accountId, start, end);

    const client = await soap.createClientAsync(bingAuthenticationConfig.api.report);
    client.addSoapHeader({
      'tns:AuthenticationToken': token.access_token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
    });

    const requiredFields: string[] = Array.from(bingReportTypesRequiredFields[reportType]);
    if (fields && fields.indexOf('FullPosition') > -1) {
      requiredFields.push('AveragePosition');
    }

    let requestFields = subsetFields(bingReportTypes[reportType], fields, requiredFields);

    if (
      (reportType === 'AccountPerformanceReport' ||
        reportType === 'AdGroupPerformanceReport' ||
        reportType === 'CampaignPerformanceReport') &&
      fields
    ) {
      const impressionShareRequestFields = subsetFields(performanceStatisticsFields, fields);
      if (impressionShareRequestFields.length > 0) {
        console.log('in performance statistics fields request');
        if (fields.filter(f => removeWhenUsePerformanceStatisticsFields.has(f)).length > 0) {
          throw new BadRequestError(
            "Can't report impression share fields together with TopVsOther, BidMatchType or DeviceOS field"
          );
        }
        requestFields = requestFields.concat(impressionShareRequestFields);
      }
    }

    // Add Final URL if supported by the endpoint
    if (
      requestFields.indexOf('DestinationUrl') > -1 &&
      requestFields.indexOf('FinalUrl') === -1 &&
      bingReportTypes[reportType].indexOf('FinalUrl') > -1
    ) {
      requiredFields.push('FinalUrl');
    }
    if (requestFields.indexOf('FinalUrl') > -1) {
      requiredFields.push('FinalUrlSuffix');
    }

    const reportRequest = {
      ReportRequest: {
        attributes: {'xsi:type': actualReportType + 'Request'},
        Format: 'Csv',
        FormatVersion: '2.0',
        ReportName: 'KeywordPerfTestReport_0612',
        Aggregation: requestFields.indexOf(this.dateColumn) > -1 ? 'Daily' : 'Summary',
        Columns: {[actualReportType + 'Column']: requestFields},
        Scope: {AccountIds: [{'q1:long': accountId}]},
        Time: {
          CustomDateRangeEnd: {Day: end.getDate(), Month: end.getMonth() + 1, Year: end.getFullYear()},
          CustomDateRangeStart: {Day: start.getDate(), Month: start.getMonth() + 1, Year: start.getFullYear()},
        },
      },
    };

    return client.SubmitGenerateReportAsync(reportRequest);
  }

  async requestCompetitionReport(token: Token, accountId: string, start: Date, end: Date, fields?: string[]) {
    console.info('Insights Request (competition)', token, accountId, start, end);

    const client = await soap.createClientAsync(bingAuthenticationConfig.api.adInsight);
    client.addSoapHeader({
      'tns:AuthenticationToken': token.access_token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
      'tns:CustomerAccountId': accountId,
    });

    const SearchParameter: any = [
      {
        attributes: {'xsi:type': 'DateRangeSearchParameter'},
        EndDate: {Day: end.getDate(), Month: end.getMonth() + 1, Year: end.getFullYear()},
        StartDate: {Day: start.getDate(), Month: start.getMonth() + 1, Year: start.getFullYear()},
      },
    ];
    if (fields && fields.indexOf(this.dateColumn) > -1) {
      SearchParameter.push({
        attributes: {'xsi:type': 'AuctionSegmentSearchParameter'},
        Segment: 'Day',
      });
    }

    const insightsRequest = {
      EntityType: 'Account',
      SearchParameters: {
        SearchParameter,
      },
    };

    return await client.GetAuctionInsightDataAsync(insightsRequest);
  }

  buildDataCompetition(res: any) {
    let report: any[];

    if (res.Segments) {
      // build daily
      const dateColumnName = this.dateColumn;
      report = res.Entries.AuctionInsightEntry.map((domain: any) => {
        return domain.SegmentedKpis.AuctionInsightKpi.map((datum: any) => {
          datum.domain = domain.DisplayDomain;

          const date = datum.Segments.string[0].split('/');
          datum[dateColumnName] = `${date[2]}-${date[0].length === 1 ? `0${date[0]}` : date[0]}-${
            date[1].length === 1 ? `0${date[1]}` : date[1]
          }`;
          delete datum.Segments;

          return datum;
        });
      }).reduce((a: any[], b: any[]) => a.concat(b), []);
    } else {
      // build total
      report = res.Entries.AuctionInsightEntry.map((domain: any) => ({
        domain: domain.DisplayDomain,
        ...domain.AggregatedKpi,
      }));
    }

    return report.map((datum: any) => {
      // unique field name for AveragePosition
      datum.competitionAveragePosition = datum.AveragePosition;
      delete datum.AveragePosition;
      // fix names to deprecated names (ConversionsQualified to Conversions V13 to V12 names)
      datum.Conversions = datum.ConversionsQualified;
      delete datum.ConversionsQualified;
      return datum;
    });
  }

  async reportData(
    account: BingAccount,
    dateRange: DateRange,
    config: BingReportDataConfig
  ): Promise<AsyncDataResponse> {
    if (!(config.type in bingReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    // Special Sync Report
    if (config.type === 'competition') {
      try {
        const res = await this.requestCompetitionReport(
          account.token,
          config.account,
          dateRange.start,
          dateRange.end,
          config.fields
        );
        if (!res[0].Result.Entries) {
          return new DataResponse([]);
        }

        const report = this.buildDataCompetition(res[0].Result);

        return new DataResponse(report);
      } catch (e) {
        console.error(JSON.stringify(e));
        if (
          JSON.stringify(e).indexOf(
            'Authentication failed. Either supplied credentials are invalid or the account is inactive'
          ) > -1
        ) {
          throw new AuthorizationError(
            'Authentication failed. Either supplied credentials are invalid or the account is inactive'
          );
        }
        throw new Error('Could not create insights report');
      }
    }

    // Regular Reports
    try {
      // can fetch 36 months back
      // https://docs.microsoft.com/en-us/advertising/guides/report-data-retention-time-periods?view=bingads-13
      const earliest = new Date(new Date().getTime() - 365 * 3 * dayTime);
      if (dateRange.start < earliest) {
        earliest.setHours(0, 0, 0, 0); // report use datetime, set it to the start of the date
        dateRange.start = earliest;
      }
      if (dateRange.start > dateRange.end) {
        return new DataResponse([]);
      }

      let reportId;
      do {
        // For some reason need to retry a few times
        const reportDetails = await this.requestReport(
          account.token,
          config.account,
          dateRange.start,
          dateRange.end,
          bingReportTypeName[config.type],
          config.fields
        );
        reportId = reportDetails[0].ReportRequestId;
      } while (!reportId);

      return new AsyncDataResponse(reportId);
    } catch (e) {
      console.error(e);
      console.error(JSON.stringify(e));
      if (e.code && e.code > 0) {
        throw e;
      }
      if (e.cause) {
        const causeDetail = e.cause.root.Envelope.Body.detail;
        const faultDetail = e.cause.root.Envelope.Body.Fault.detail;
        console.error('cause', causeDetail || faultDetail);
        if (JSON.stringify(e.cause).indexOf('InvalidCredentials') > -1) {
          throw new AuthorizationError('Invalid Credentials');
        }

        // You can no longer use this personal Microsoft account to access Bing Ads. Please sign in using your work account instead.
        if (
          faultDetail &&
          faultDetail.AdApiFaultDetail &&
          faultDetail.AdApiFaultDetail.Errors &&
          faultDetail.AdApiFaultDetail.Errors.AdApiError &&
          faultDetail.AdApiFaultDetail.Errors.AdApiError.ErrorCode === 'PersonalIdentityMigratedToWork'
        ) {
          throw new BadRequestError(faultDetail.AdApiFaultDetail.Errors.AdApiError.Message);
        }
      }
      throw new Error('Could not create report');
    }
  }

  async asyncReportStatus(account: BingAccount, dateRange: DateRange, config: any, reportInfo: string) {
    const client = await soap.createClientAsync(bingAuthenticationConfig.api.report);
    client.addSoapHeader({
      'tns:AuthenticationToken': account.token.access_token,
      'tns:DeveloperToken': bingAuthenticationConfig.devToken,
    });

    const req = await client.PollGenerateReportAsync({ReportRequestId: reportInfo});

    const reportStatus = req[0].ReportRequestStatus;
    if (reportStatus && reportStatus.Status === 'Success') {
      return reportStatus;
    }
    return false;
  }

  attachUtmParameters(datum: Dictionary): Dictionary {
    let dUrl: string = datum.DestinationUrl || datum.FinalUrl;
    if (dUrl) {
      if (!dUrl.startsWith('http')) {
        dUrl = 'http://' + dUrl;
      }

      // Replace URL variables parameters
      Object.entries(urlVariables).forEach(([k, v]) => {
        const kName = `{${k}}`;
        if (v in datum && dUrl.indexOf(kName) > -1) {
          dUrl = dUrl.replace(kName, encodeURIComponent(datum[v]));
        }
      });

      const params = new url.URLSearchParams(url.parse(dUrl).query as string);
      datum.DestinationUrl_utm_source = params.get('utm_source');
      datum.DestinationUrl_utm_medium = params.get('utm_medium');
      datum.DestinationUrl_utm_campaign = params.get('utm_campaign');
      datum.DestinationUrl_utm_content = params.get('utm_content');
      datum.DestinationUrl_utm_term = params.get('utm_term');
    }

    return datum;
  }

  async asyncReportData(
    account: BingAccount,
    dateRange: DateRange,
    config: BingReportDataConfig,
    reportInfo: string,
    reportStatus: any
  ) {
    if (reportStatus.ReportDownloadUrl) {
      const isDimensionsReport = Boolean(bingDimensionsReportTypeName[String(bingReportTypeName[config.type])]);

      let data: any[];
      let fileContent: string = (await new RemoteUnZipper(reportStatus.ReportDownloadUrl).load()) as string;
      fileContent = fileContent.replace(/\r\n/g, '\n').split('\n').slice(10, -3).join('\n');
      data = CSV2JSON(fileContent).map((datum: any) => {
        this.attachUtmParameters(datum);

        if (datum.AveragePosition) {
          // AveragePosition to formula
          datum.FullPosition = Math.round(datum.AveragePosition * datum.Impressions);
        }

        if (datum.FinalUrl && datum.FinalUrlSuffix) {
          datum.FinalUrl += '?' + datum.FinalUrlSuffix;
        }

        // fix names to deprecated names (ConversionsQualified to Conversions V13 to V12 names)
        if (datum.ConversionsQualified) {
          datum.Conversions = datum.ConversionsQualified;
          delete datum.ConversionsQualified;
        }

        // fix names to deprecated names (AllConversionsQualified to AllConversions V13 to V12 names)
        if (datum.AllConversionsQualified) {
          datum.AllConversions = datum.AllConversionsQualified;
          delete datum.AllConversionsQualified;
        }

        return datum;
      });

      if (config.type === 'account' || config.type === 'campaigns' || config.type === 'adgroups') {
        // fix performance fields value
        data = data.map(datum => {
          // fix names to deprecated names (ConversionsQualified to Conversions V13 to V12 names)
          datum.Conversions = datum.ConversionsQualified;
          delete datum.ConversionsQualified;
          performanceStatisticsFields.forEach(f => {
            if (datum[f]) {
              datum[f] = Number(datum[f].replace(/%/g, '')) / 100;
            }
          });
          return datum;
        });
      }
      if (config.type === 'goals') {
        // fix names to deprecated names (V13 to V12 names)
        data = data.map(datum => {
          // fix names to deprecated names (AllConversionsQualified to AllConversions V13 to V12 names)
          datum.Conversions = datum.AllConversionsQualified;
          delete datum.AllConversionsQualified;
          datum.Revenue = datum.AllRevenue;
          delete datum.AllRevenue;

          return datum;
        });
      }
      if (isDimensionsReport) {
        // remove Clicks metric from dimensions tables
        data = data.map(datum => {
          delete datum.Clicks;

          return datum;
        });
      }

      return new DataResponse(data);
    } else {
      console.info('Report has no data');
      return new DataResponse([]);
    }
  }

  async formatReportData(data: Dictionary[], account?: BingAccount, config?: any) {
    let formatted = data;
    if (subsetFields(utmFields, config.fields).length) {
      // if report UTM's
      // Build Auto Tagging Dictionary (in the sub-account level)
      const autoTagByAccount: Dictionary = {};
      if (account) {
        config[this.configMainKey].forEach((a: string) => {
          const subAccount = (account.activeAccounts || []).find(sub => sub.Id === a);
          if (subAccount) {
            autoTagByAccount[a] = subAccount.autoTagType;
          }
        });
      }

      formatted = data.map(datum => {
        const autoTagType = autoTagByAccount[String(datum[this.configMainKey])];
        switch (autoTagType) {
          case 'Replace':
            // Microsoft Advertising will automatically append the supported UTM tracking codes, and replace any of the existing and supported UTM tracking codes that you added to your ad or keyword's final URL.
            Object.entries(utmDefault).forEach(([key, value]) => {
              datum[key] = value;
            });
            Object.entries(utmMapping).forEach(([key, value]) => {
              datum[key] = datum[value];
            });

            return datum;
          case 'Preserve':
            // Microsoft Advertising will automatically append the supported UTM tracking codes, and preserve any existing UTM tracking codes that you added to your ad or keyword's final URL.
            const tmp = this.attachUtmParameters(datum);

            Object.entries(utmDefault).forEach(([key, value]) => {
              tmp[key] = datum[key] || value;
            });
            Object.entries(utmMapping).forEach(([key, value]) => {
              tmp[key] = datum[key] || datum[value];
            });

            return tmp;
          default:
            return this.attachUtmParameters(datum);
        }
      });
    }

    return formatted;
  }

  async augmentReportData(
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot,
    accountSnapshot: FirebaseFirestore.DocumentSnapshot,
    dateRange: DateRange,
    fields: Set<string>,
    config: any,
    mainData: Dictionary[]
  ): Promise<Dictionary[]> {
    const dimensionsToIgnore = ['SearchQuery', 'Keyword', 'DestinationUrl_utm_term', this.configMainKey];
    return this.getCustomReportData(
      organizationSnapshot,
      accountSnapshot,
      dateRange,
      fields,
      config,
      mainData,
      dimensionsToIgnore
    );
  }

  async getCustomReportData(
    organizationSnapshot: FirebaseFirestore.DocumentSnapshot,
    accountSnapshot: FirebaseFirestore.DocumentSnapshot,
    dateRange: DateRange,
    fields: Set<string>,
    config: any,
    mainData: Dictionary[],
    dimensionsToIgnore: string[]
  ): Promise<Dictionary[]> {
    const newFields: Set<string> = new Set(fields);
    dimensionsToIgnore.forEach(dim => newFields.delete(dim));

    // Get data at a different level (depends on fields)
    const params: ReportRequestParams = {dateRange, fields: newFields, config, options: {aggregate: true, live: true}};
    const report = new DataConnectorReport(this, params, organizationSnapshot);
    await report.init(accountSnapshot);
    const levelData = ((await report.get()) as any).data;

    // Get dimensions set
    const dimensions: Set<string> = new Set(newFields);
    dimensions.delete('Spend');
    dimensions.delete('Clicks');
    dimensions.delete('Impressions');
    const dimensionsArr = Array.from(dimensions);

    const index = (row: Dictionary) => dimensionsArr.map(d => row[d] || 'null').join('_');

    // Index the level data
    const levelDataMap: Dictionary = {};
    levelData.forEach((row: any) => {
      dimensionsToIgnore.forEach(dim => (row[dim] = null));
      levelDataMap[index(row)] = row;
    });

    const metrics = ['Spend', 'Clicks', 'Impressions'];
    const rowsToRemove: Set<number> = new Set();
    mainData.forEach((row, i) => {
      const rowIndex = index(row);
      if (rowIndex in levelDataMap) {
        for (const metric of metrics) {
          // Because of rounding errors in subtraction, number can finalize as negative (close to zero)
          levelDataMap[rowIndex][metric] = Math.max(0, levelDataMap[rowIndex][metric] - row[metric]);
        }
      } else {
        rowsToRemove.add(i);
      }
    });

    return mainData.filter((_, i) => !rowsToRemove.has(i)).concat(levelData);
  }

  queries(account: BingAccount) {
    const accounts = account.activeAccounts || [];
    const accountQueries: any[] = accounts.map(a => ({account: a.Id}));

    const tasks: Dictionary<Omit<BingReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(k => (tasks[k] = accountQueries));

    return tasks;
  }

  private adAccountName(adAccount: BingSubAccount) {
    return adAccount.Name + ' (' + adAccount.Number + ')';
  }
}
