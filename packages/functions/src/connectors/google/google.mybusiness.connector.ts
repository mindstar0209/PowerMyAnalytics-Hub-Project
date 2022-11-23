import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {GoogleAPIClient} from './google.helper';
import {googleAuthenticationConfig, locationStateResolver} from './google.config';
import {GoogleAccount, GoogleOAuthProvider} from './google.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {BadRequestError} from '../../utils/errors/errors';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {flatArrayList} from '../../utils/flat-array/flat-array';
import {accountsService} from '../../services';
import * as express from 'express';

const moment = require('moment-timezone');

type GoogleMyBusinessType = 'locations' | 'insights' | 'reviews';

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
  title = 'Google My Business';
  wwwConnectorId = 'google-my-business';

  configMainKey = 'location_id';
  configSecondaryKey = 'account_id';
  queriesGroupKeys = ['account_id'];
  queriesGroupUniqueKeys = ['location_id'];

  dateRangeInvariant = new Set<GoogleMyBusinessType>(['locations']);
  dateRangeExclusive = new Set<GoogleMyBusinessType>(['insights']);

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
  };

  dataStudioConfig = {
    sourceNames: ['GOOGLE_MY_BUSINESS'],
    appsScriptId: '1Piin8Q1P-nS5hzIf3hlt_BxkaS15WGerM73H8tK_LZmeOd8pYqeuYZ-g',
    deploymentId: 'AKfycbzIHINVV9n225Eep9or9gUuZqtC978IL8e4ugckK56hcMyVR8YRjqqcpbkPgKyEW_UM',
    templateId: 'c7a937f4-bc0c-4d1a-b716-6c1eae6ce19d',
  };

  reportTypes: GoogleMyBusinessType[] = ['locations', 'insights', 'reviews'];

  client = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.main);
  accountsClient = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.accounts);
  locationsClient = new GoogleAPIClient(googleAuthenticationConfig.api.myBusiness.locations);

  constructor() {
    super('google_mybusiness', new GoogleOAuthProvider());
    this.init();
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
          const locations = await this.accountLocations(a.name, account.token, ['name', 'storeCode', 'title']);

          const locationsMap: Dictionary = {};
          locations.forEach(l => {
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
  buildLocationMetrics(locationMetrics: any, startDate: string): any[] {
    const timezone = locationMetrics.timeZone;

    // start with empty dates object
    const dates: any = {};
    // forEach metric
    locationMetrics.metricValues.forEach(({metric, dimensionalValues}: any) => {
      if (!metric) {
        return;
      }
      // forEach date
      dimensionalValues.forEach(({timeDimension, value}: any) => {
        const date = moment.tz(timeDimension.timeRange.startTime, timezone).format().substr(0, 10);
        if (date > startDate) {
          // add new date if not exist
          if (!(date in dates)) {
            dates[date] = {
              location_id: locationMetrics.locationName.split('/')[3],
              date,
            };
          }
          // add the metric value to the date
          dates[date][metric] = value;
        }
      });
    });

    return Object.keys(dates).map(d => dates[d]);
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

    let locations: string[];
    if (config.location_id && config.location_id !== '') {
      // if location_id is empty string report 'All locations'
      locations = Array.isArray(config.location_id) ? config.location_id : [config.location_id];
    } else {
      if (!myBusinessAccount.locations) {
        throw new BadRequestError('Your connected account has no locations to report on');
      }
      locations = Object.keys(myBusinessAccount.locations);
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
        dateRange.start = moment(dateRange.start).subtract(1, 'days').toDate(); // timezone issue

        // no data 4 days from today. enforced tasker to not ask for them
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
        // report Maximum start time is 18 months from today
        const earliest = new Date(Date.now() - 30 * 18 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (new Date(dateRange.start.getTime() + dayTime) > dateRange.end) {
          // At least one day between start and end
          return new DataResponse([]);
        }

        // 10 locations per request
        const insightsReports = await Promise.all(
          chunkArray(locations, 10).map(async locationsChunk => {
            const body: any = {
              locationNames: locationsChunk.map(l => this.buildLocationPath(config.account_id, l)),
              basicRequest: {
                metricRequests: [
                  {
                    metric: 'ALL',
                    options: ['AGGREGATED_DAILY'],
                  },
                ],
                timeRange: {
                  startTime: dateRange.start,
                  endTime: dateRange.end,
                },
              },
            };
            const insights = await this.client.request(
              config.account_id + '/locations:reportInsights',
              account.token,
              body,
              'POST'
            );

            if (!('locationMetrics' in insights)) {
              return [];
            }

            return insights.locationMetrics;
          })
        );

        report = flatArrayList(
          insightsReports.map(r =>
            r.map((datum: any) => this.buildLocationMetrics(datum, toShortISO(dateRange.start)))
          ),
          2
        ).map((datum: any) => ({
          ...datum,
          searchByType: JSON.stringify({
            'Direct Searches': datum.QUERIES_DIRECT || 0,
            'Discovery Searches': (datum.QUERIES_INDIRECT || 0) - (datum.QUERIES_CHAIN || 0), // QUERIES_INDIRECT includes QUERIES_CHAIN searches (issue #1373)
            'Branded Searches': datum.QUERIES_CHAIN || 0,
          }),
          customerAction: JSON.stringify({
            'Actions: Website': datum.ACTIONS_WEBSITE || 0,
            'Actions: Phone': datum.ACTIONS_PHONE || 0,
            'Actions: Driving Directions': datum.ACTIONS_DRIVING_DIRECTIONS || 0,
          }),
          listingSource: JSON.stringify({
            'Views: Maps': datum.VIEWS_MAPS || 0,
            'Views: Search': datum.VIEWS_SEARCH || 0,
          }),
        }));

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
