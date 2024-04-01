import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {GoogleAPIClient} from './google.helper';
import {
  googleAuthenticationConfig,
  googleMyBusinessFieldsLegacyToAPI,
  googleMyBusinessMetrics,
  locationStateResolver,
} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {BadRequestError} from '../../utils/errors/errors';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {accountsService} from '../../services';
import * as express from 'express';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {Task} from '../../background/tasker/tasker';
import {Reference} from 'firebase-admin/database';

const moment = require('moment-timezone');

type GoogleMyBusinessType = 'locations' | 'insights' | 'search_insights' | 'reviews';

export interface GoogleMyBusinessReportDataConfig extends ReportDataConfig {
  type: GoogleMyBusinessType;
  account_id: string;
  location_id?: string | string[];
}

export interface GoogleMyBusinessAccount {
  accountName: string;
  name: string;
}

export interface GoogleMyBusinessSubAccount {
  id: string;
  name: string;
  locations: Dictionary<string>;
}

export interface GoogleMyBusinessLocation {
  name: string;
  title: string;
  categories: any;
  storeCode: string;
  primaryCategory: any;
  websiteUri: string;
  openInfo: any;
  metadata: any;
  serviceArea: any;
  storefrontAddress: any;
  profile?: {
    description: string;
  };
}

export interface GoogleMyBusinessBuiltLocation {
  account_id: string;
  location_id: string;
  location_name: string;
}

export class GoogleMybusinessConnector extends DataConnector<
  GoogleAccount,
  GoogleOAuthProvider,
  GoogleMyBusinessReportDataConfig
> {
  title = 'Google Business Profile';
  wwwConnectorId = 'google-my-business';

  configMainKey = 'location_id';
  configSecondaryKey = 'account_id';

  dontFetch: Set<GoogleMyBusinessType> = new Set(['search_insights']);

  dateRangeSensitive = {
    search_insights: Infinity,
  };
  dateRangeInvariant = new Set<GoogleMyBusinessType>(['locations']);

  tablesJoin = {
    insights: {
      locations: {
        isUnique: true,
        keys: ['account_id', 'location_id'],
      },
    },
    reviews: {
      locations: {
        isUnique: true,
        keys: ['account_id', 'location_id'],
      },
    },
    search_insights: {
      locations: {
        isUnique: true,
        keys: ['account_id', 'location_id'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['GOOGLE_MY_BUSINESS'],
    appsScriptId: '1Piin8Q1P-nS5hzIf3hlt_BxkaS15WGerM73H8tK_LZmeOd8pYqeuYZ-g',
    deploymentId: 'AKfycbzIHINVV9n225Eep9or9gUuZqtC978IL8e4ugckK56hcMyVR8YRjqqcpbkPgKyEW_UM',
    templateId: 'c5d21e89-2bec-4d76-81a8-1dea8f9e5f8c',
  };

  reportTypes: GoogleMyBusinessType[] = ['locations', 'insights', 'reviews', 'search_insights'];

  client = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.main);
  accountsClient = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.accounts);
  locationsClient = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.locations);
  insightsClient = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.insights);

  fieldsMapper = new FieldsMapper(googleMyBusinessFieldsLegacyToAPI);

  constructor() {
    super('google_mybusiness', new GoogleOAuthProvider());
    this.init();
  }

  canRun(task: Task, management: any): boolean {
    const counter = management.all || 0;
    return counter < (3000 * 8) / 60; // 3000 requests per minute = 50 per second)   a batch starts every 8 minutes - and we allow 3000 per minute
  }

  localPreRun(task: Task, management: any, exists = false): void {
    if (!management.all) {
      management.all = 0;
    }
    management.all++;
  }

  getReqConfig(req: express.Request) {
    const config = super.getReqConfig(req);

    const accountsSize = [...config.account_id].filter(Boolean).length;
    const locationsSize = [...config.location_id].filter(Boolean).length;
    if (accountsSize && locationsSize) {
      throw new BadRequestError(
        'Community Connector Error: Conflicting selections in connector configuration | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/community-connector-error-conflicting-selections-in-connector-configuration'
      ); // #2576
    }

    return config;
  }

  async accounts(token: Token): Promise<GoogleMyBusinessAccount[]> {
    const res = await this.accountsClient.request('accounts', token);

    return res.accounts;
  }

  async accountLocations(accountName: string, token: Token, fields: string[]): Promise<GoogleMyBusinessLocation[]> {
    const res = await this.locationsClient.request(
      `${accountName}/locations?read_mask=${fields.join(',')}&pageSize=100`,
      token
    );

    return res.locations || [];
  }

  getConfigName(account: GoogleAccount, config: any) {
    const accounts = account.myBusinessAccounts || [];
    const adAccount = accounts.find(a => a.id === config.account_id);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    const locationName = adAccount.locations[config[this.configMainKey]];
    if (!locationName) {
      return super.getConfigName(account, config);
    }

    return locationName;
  }

  buildLocations(accounts: GoogleMyBusinessSubAccount[]): GoogleMyBusinessBuiltLocation[] {
    return accounts
      .map(a => {
        return Object.keys(a.locations).map(l => ({
          account_id: a.id,
          location_id: l,
          location_name: a.locations[l],
        }));
      })
      .reduce((a, b) => a.concat(b), []);
  }

  locationsSet(locations: GoogleMyBusinessBuiltLocation[]) {
    const uniqueLocations: Dictionary = {};
    locations.forEach(l => {
      uniqueLocations[l.location_id] = l;
    });

    return Object.values(uniqueLocations);
  }

  async accountConfig(account: GoogleAccount): Promise<ConfigItem[]> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    let reducedAccounts;
    try {
      const accounts = await this.accounts(account.token);

      // update database with accounts relevant data
      reducedAccounts = await Promise.all(
        accounts.map(async a => {
          const locations = await this.accountLocations(a.name, account.token, [
            'name',
            'storeCode',
            'title',
            'metadata',
          ]);

          const locationsMap: Dictionary = {};
          locations
            .filter(l => l.metadata && l.metadata.hasVoiceOfMerchant) // filter out "The caller does not have permission" locations #3486
            .forEach(l => {
              const locationId = this.extractLocationId(l.name);
              locationsMap[locationId] = l.storeCode ? `${l.title} (${l.storeCode})` : l.title; // append storeCode to location name if defined #2492
            });

          return {id: a.name, name: a.accountName || 'Unknown', locations: locationsMap};
        })
      );
    } catch (e) {
      console.error(e);

      reducedAccounts = account.myBusinessAccounts; // fetching failed, try to take from DB

      if (!reducedAccounts) {
        throw new Error('Failed in fetching google my business config');
      }
    }

    await accountsService.update(this.provider.id(account), {myBusinessAccounts: reducedAccounts});

    const locations = this.buildLocations(reducedAccounts);
    return [
      {
        type: 'INFO',
        name: 'gmb_instructions',
        displayName: 'Select Accounts **OR** Individual Locations to report on:',
      },
      {
        type: 'SELECT_MULTIPLE',
        name: 'account_id',
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: reducedAccounts.map(a => ({
          label: `All locations of ${a.name} account (${Object.keys(a.locations).length} locations)`,
          value: a.id,
        })),
      },
      {
        type: 'SELECT_MULTIPLE',
        name: 'location_id',
        displayName: 'Individual Locations',
        helpText: 'Select the locations you want to report on',
        options: this.locationsSet(locations).map(l => ({
          // location could be under multiple accounts
          label: l.location_name,
          value: l.location_id,
        })),
      },
    ];
  }

  // Arrange report by days (not by metrics)
  buildLocationMetrics(
    dailyInsights: {dailyMetric: string; timeSeries: {datedValues: {date: any; value?: string}[]}}[]
  ): any[] {
    const dates: any = {}; // start with empty dates object

    dailyInsights.forEach(dailyByMetric => {
      const metric = this.fieldsMapper.reverseDictionary[dailyByMetric.dailyMetric] || dailyByMetric.dailyMetric; // preserve legacy (v4.9 API) metric names

      // forEach metric
      dailyByMetric.timeSeries.datedValues.forEach((daily: any) => {
        // forEach date
        const date = `${daily.date.year}-${daily.date.month}-${daily.date.day}`;

        if (!(date in dates)) {
          dates[date] = {
            date,
          };
        }

        dates[date][metric] = daily.value || null;
      });
    });

    return Object.values(dates);
  }

  buildLocationPath(accountId: string, locationId: string) {
    return `${accountId}/locations/${locationId}`;
  }

  extractLocationId(locationPath: string) {
    return locationPath.split('/')[1];
  }

  async reportData(
    account: GoogleAccount,
    dateRange: DateRange,
    config: GoogleMyBusinessReportDataConfig
  ): Promise<DataResponse> {
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);

    if (!account.myBusinessAccounts) {
      throw new BadRequestError('Account has no Google My Business accounts. Please reconnect. | ');
    }

    const myBusinessAccount = account.myBusinessAccounts.find(a => a.id === config.account_id);
    if (!myBusinessAccount) {
      throw new BadRequestError('Account not found');
    }

    let report;
    switch (config.type) {
      case 'locations':
        report = await this.accountLocations(config.account_id, account.token, [
          'name',
          'storeCode',
          'title',
          'categories',
          'storefrontAddress',
          'serviceArea',
          'websiteUri',
          'openInfo',
          'metadata',
          'profile',
        ]);

        const reportsData = report.map(datum => {
          // build address data #1834
          const address: Dictionary = {},
            fullAddressArray = [];
          const addressFields = ['sublocality', 'locality', 'administrativeArea', 'postalCode', 'regionCode']; // the order is important for building the fullAddress
          if (datum.storefrontAddress) {
            address.addressLines = datum.storefrontAddress.addressLines
              ? datum.storefrontAddress.addressLines.join(', ')
              : null;
            fullAddressArray.push(address.addressLines);

            for (const field of addressFields) {
              const value = datum.storefrontAddress[field];
              if (value) {
                address[field] = value;
                fullAddressArray.push(value);
              }
              address.fullAddress = fullAddressArray.join(', ');
            }
          } else {
            // address fallback
            address.fullAddress = datum.serviceArea
              ? datum.serviceArea.places
                ? datum.serviceArea.places.placeInfos[0].name
                : null
              : null;
          }

          const openInfoStatus = datum.openInfo ? datum.openInfo.status : null;
          const isDisabled = openInfoStatus === 'CLOSED_PERMANENTLY'; // boolean, deprecated - update with estimate value https://github.com/Power-My-Analytics/issues/issues/2457#issuecomment-1004772659
          const locationState: any = {};
          const urls: any = {};
          if (datum.metadata) {
            // preserve field names for v4.9 API locationState fields that moved to metadata and urls fields
            Object.keys(locationStateResolver).forEach(k => {
              locationState[k] = datum.metadata[locationStateResolver[k]];
            });

            const isDuplicate = Boolean(datum.metadata.duplicateLocation);
            if (isDuplicate) {
              locationState.isDuplicate = isDuplicate;

              urls.duplicate_locationName = datum.metadata.duplicateLocation;
              urls.duplicate_placeId = datum.metadata.placeId;
            }

            urls.placeId = datum.metadata.placeId;
            urls.mapsUrl = datum.metadata.mapsUri;
            urls.newReviewUrl = datum.metadata.newReviewUri;
          }

          return {
            account_name: myBusinessAccount.name,
            location_id: this.extractLocationId(datum.name),
            location_name: datum.title,
            storeCode: datum.storeCode || null,
            isDisabled,
            primaryCategory: datum.categories
              ? datum.primaryCategory
                ? datum.primaryCategory.displayName
                : null
              : null,
            websiteUrl: datum.websiteUri,
            urls,
            locationState,
            openInfoStatus,
            description: datum.profile ? datum.profile.description : null,
            address,
          };
        });

        return new DataResponse(reportsData);

      case 'insights':
        // no data 3 days from today. enforced tasker to not ask for them
        const latest = new Date(Date.now() - 3 * dayTime);
        if (dateRange.end > latest) {
          // shift dates window
          dateRange.end = latest;
          if (!config.fields) {
            // Is coming from task
            const diff = moment(new Date(dateRange.end)).diff(moment(new Date(latest)), 'days') + 1;
            dateRange.start = moment(dateRange.start).subtract(diff, 'days').toDate();
          }
        }

        if (dateRange.start > dateRange.end) {
          return new DataResponse([]);
        }

        const metrics = subsetFields(googleMyBusinessMetrics, this.fieldsMapper.translate(config.fields || []));
        if (!metrics.length) {
          return new DataResponse([]);
        }

        const insights = await this.insightsClient.request(
          `locations/${config.location_id}:fetchMultiDailyMetricsTimeSeries?${metrics
            .map(metric => `dailyMetrics=${metric}`)
            .join('&')}&dailyRange.start_date.year=${dateRange.start.getFullYear()}&dailyRange.start_date.month=${
            dateRange.start.getMonth() + 1
          }&dailyRange.start_date.day=${dateRange.start.getDate()}&dailyRange.end_date.year=${dateRange.end.getFullYear()}&dailyRange.end_date.month=${
            dateRange.end.getMonth() + 1
          }&dailyRange.end_date.day=${dateRange.end.getDate()}`,
          account.token
        );

        report = this.buildLocationMetrics(insights.multiDailyMetricTimeSeries[0].dailyMetricTimeSeries).map(
          (datum: any) => {
            const viewsMaps =
              Number(datum.BUSINESS_IMPRESSIONS_DESKTOP_MAPS || 0) +
              Number(datum.BUSINESS_IMPRESSIONS_MOBILE_MAPS || 0);
            const viewsSearch =
              Number(datum.BUSINESS_IMPRESSIONS_DESKTOP_SEARCH || 0) +
              Number(datum.BUSINESS_IMPRESSIONS_MOBILE_SEARCH || 0);

            return {
              ...datum,

              // legacy metrics
              VIEWS_MAPS: viewsMaps,
              VIEWS_SEARCH: viewsSearch,

              // collections
              customerAction: JSON.stringify({
                'Actions: Website': datum.ACTIONS_WEBSITE || 0,
                'Actions: Phone': datum.ACTIONS_PHONE || 0,
                'Actions: Driving Directions': datum.ACTIONS_DRIVING_DIRECTIONS || 0,
              }),
              listingSource: JSON.stringify({
                'Views: Maps': viewsMaps || 0,
                'Views: Search': viewsSearch || 0,
              }),
            };
          }
        );

        return new DataResponse(report);
      case 'search_insights':
        const searchKeywords = await this.insightsClient.request(
          `locations/${
            config.location_id
          }/searchkeywords/impressions/monthly?monthlyRange.start_month.year=${dateRange.start.getFullYear()}&monthlyRange.start_month.month=${
            dateRange.start.getMonth() + 1
          }&monthlyRange.end_month.year=${dateRange.end.getFullYear()}&monthlyRange.end_month.month=${
            dateRange.end.getMonth() + 1
          }&pageSize=100`,
          account.token
        );

        report = (searchKeywords.searchKeywordsCounts || []).map((datum: any) => {
          const value = datum.insightsValue.value || null;
          const threshold = datum.insightsValue.threshold ? `< ${datum.insightsValue.threshold}` : null;

          return {
            date: toShortISO(dateRange.start),

            searchKeyword: datum.searchKeyword,
            insightsValue: {
              value,
              threshold,
              consolidated: value || threshold,
            },
          };
        });

        return new DataResponse(report);
      case 'reviews':
        // no live report live requests because of the calls limit
        if (config.fields) {
          return new DataResponse([]);
        }

        const locationReviews = await this.client.request(
          this.buildLocationPath(config.account_id, config.location_id as any) + '/reviews?pageSize=50',
          account.token
        );

        report = (locationReviews.reviews || []).filter(Boolean).map((datum: any) => {
          datum.date = new Date(datum.createTime).toISOString().substr(0, 10);

          return datum;
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  locationsConfigs(accounts: GoogleMyBusinessSubAccount[]) {
    const configs = this.buildLocations(accounts);

    return configs.map(l => ({
      account_id: l.account_id,
      location_id: l.location_id,
    }));
  }

  queries(account: GoogleAccount): {[key: string]: {account_id: string}[]} {
    const accounts = account.myBusinessAccounts;
    if (!accounts) {
      return {};
    }

    const configs = accounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<GoogleMyBusinessReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));
    tasks.insights = this.locationsConfigs(accounts);
    tasks.reviews = this.locationsConfigs(accounts);

    return tasks;
  }

  async reportQueries(
    account: GoogleAccount
  ): Promise<{[key: string]: {account_id: string; location_id?: string | string[]}[]}> {
    const accounts = account.myBusinessAccounts;
    if (!accounts) {
      return {};
    }

    const configs = this.locationsConfigs(accounts);

    const tasks: Dictionary<Omit<GoogleMyBusinessReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }
}
