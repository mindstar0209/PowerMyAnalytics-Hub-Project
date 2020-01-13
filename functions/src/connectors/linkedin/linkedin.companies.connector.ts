import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {AccountsService} from '../../services/accounts.service';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {BadRequestError} from '../../utils/errors/errors';
import {dayTime} from '../../../../shared/utils/date/date';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {ConfigItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import * as moment from 'moment-timezone';
import {LinkedInAccount, LinkedInOAuthProvider} from './linkedin.oauth';
import {BingSubAccount} from '../bing/bing.connector';

type LinkedInCompaniesType = 'lifetime_follower' | 'lifetime_page' | 'lifetime_share' | 'daily_follower' | 'daily_page' | 'daily_share' | 'share' | 'video' | 'posts';

interface LinkedInCompaniesReportDataConfig extends ReportDataConfig {
  type: LinkedInCompaniesType;
  company_urn: string;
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
  dateRangeExclusive = new Set(['daily_follower', 'daily_page', 'daily_share']);

  dataStudioConfigs = [{
    appsScriptId: '1IhSoKPGEUrpjCrKQqF_qN0mn5Gdpnz7sSd9D5Cn1yqupHE9FSGXVAQUm',
    deploymentId: 'AKfycbzGZATqdVe5SYkiG4xuzujdfTXiuRHVxnF-p8TouWGM5ZH9x-aVR32u9m0DKTykBUww',
    templateId: '1Ewno7ZHl-6lRpF3kzIPA_i41tDUQzYjM'
  }];

  reportTypes: LinkedInCompaniesType[] = ['lifetime_follower', 'lifetime_page', 'lifetime_share', 'daily_follower', 'daily_page', 'daily_share', 'posts', 'video'];

  constructor() {
    super('linkedin_companies', new LinkedInOAuthProvider());
  }

  //returns array of companies URN's and names that user is approved admin
  async companies(token: Token): Promise<LinkedInCompaniesSubAccount[]> {
    const companies = await this.provider.request('/v2/organizationalEntityAcls', token.access_token, 'companies', {q: 'roleAssignee'});
    return Promise.all(companies.elements.filter((o: any) => o.role === 'ADMINISTRATOR' && o.state === 'APPROVED').map(async o => {
      const urn = o.organizationalTarget;
      const companyData = await this.provider.request(`/v2/organizations/${urn.split(':').pop()}`, token.access_token, 'company data');
      return {
        urn,
        id: companyData.id,
        name: companyData.vanityName
      }
    }));
  }
  async accountConfig(account: GoogleAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);

    // update database with accounts relevant data
    const reducedAccounts = await Promise.all(accounts.map(async a => {
      const locations = await this.accountLocations(a.name, account.token);
      const locationsNames = locations ? locations.map(l => l.name) : [];
      return {id: a.name, name: a.accountName, locations: locationsNames};
    }));

    await AccountsService.update(this.provider.id(account), {myBusinessAccounts: reducedAccounts});

    return [{
      type: 'SELECT_SINGLE',
      name: 'accountId',
      displayName: 'Account',
      helpText: 'Select the account you want to report on',
      options: reducedAccounts.map(a => ({
        label: a.name + ' (' + a.locations.length + ' locations)',
        value: a.id
      }))
    }]
  }

  // Arrange report by days (not by metrics)
  buildLocationMetrics(locationMetrics: any): any[] {
    // start with empty dates object
    const dates: any = {};
    // forEach metric
    locationMetrics.metricValues.forEach(({metric, dimensionalValues}: any) => {
      if (!metric) {
        return;
      }
      // forEach date
      dimensionalValues.forEach(({timeDimension, value}: any) => {
        const date = timeDimension.timeRange.startTime.substr(0, 10);
        // add new date if not exist
        if (!(date in dates)) {
          dates[date] = {
            location_id: locationMetrics.locationName,
            date
          };
        }
        // add the metric value to the date
        dates[date][metric] = value;
      });
    });

    return Object.keys(dates).map(d => dates[d]);
  }

  async reportData(account: GoogleAccount, dateRange: DateRange, config: LinkedInCompaniesReportDataConfig): Promise<DataResponse> {
    if (!account.myBusinessAccounts) {
      throw new BadRequestError('Account has no Google My Business accounts');
    }

    const myBusinessAccount = account.myBusinessAccounts.find(a => a.id === config.accountId);
    if (!myBusinessAccount || !myBusinessAccount.locations) {
      throw new BadRequestError('Your connected account has no locations to report on');
    }
    const locations = myBusinessAccount.locations;


    let report;

    switch (config.type) {
      case 'locations':
        report = await this.accountLocations(config.accountId, account.token);

        const reportsData = report.map(datum => ({
          location_id: datum.name,
          location_name: datum.locationName,
          storeCode: datum.storeCode || null,
          isDisabled: datum.locationState.isDisabled || null,
          primaryCategory: datum.primaryCategory,
          websiteUrl: datum.websiteUrl,
          urls: datum.metadata,
          locationState: datum.locationState,
          description: datum.profile ? datum.profile.description : null
        }));

        return new DataResponse(reportsData);

      case 'insights':
        // no data 4 days from today. enforced tasker to not ask for them
        const latest = new Date(Date.now() - 4 * dayTime);
        if (!config.fields && dateRange.end > latest) { // shift dates window
          const diff = moment(new Date(dateRange.end)).diff(moment(new Date(latest)), 'days') + 1;
          dateRange.start = new Date(dateRange.start.getTime() - diff * dayTime);
          dateRange.end = latest;
        }
        // report Maximum start time is 18 months from today
        const earliest = new Date(Date.now() - 30 * 18 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.start > dateRange.end) {
          return new DataResponse([])
        }

        // 10 locations per request
        const insightsReports = await Promise.all(chunkArray(locations, 10).map(async locationsChunk => {
          const body: any = {
            locationNames: locationsChunk,
            basicRequest: {
              metricRequests: [
                {
                  metric: 'ALL',
                  options: ['AGGREGATED_DAILY']
                }
              ],
              timeRange: {
                startTime: dateRange.start,
                endTime: dateRange.end
              }
            }
          };
          const insights = await this.client.request(config.accountId + '/locations:reportInsights', account.token, body, 'POST');

          if (!('locationMetrics' in insights)) {
            return []
          }

          return insights.locationMetrics;
        }));

        report = insightsReports.map(r => r.map(this.buildLocationMetrics.bind(this)))
          .reduce((a: any[], b: any[]) => a.concat(b), [])
          .reduce((a: any[], b: any[]) => a.concat(b), [])
          .map((datum: any) => ({
            ...datum,
            searchByType: JSON.stringify({
              'Direct Searches': datum.QUERIES_DIRECT || 0,
              'Discovery Searches': datum.QUERIES_INDIRECT || 0,
              'Branded Searches': datum.QUERIES_CHAIN || 0
            }),
            customerAction: JSON.stringify({
              'Actions: Website': datum.ACTIONS_WEBSITE || 0,
              'Actions: Phone': datum.ACTIONS_PHONE || 0,
              'Actions: Driving Directions': datum.ACTIONS_DRIVING_DIRECTIONS || 0
            }),
            listingSource: JSON.stringify({
              'Views: Maps': datum.VIEWS_MAPS || 0,
              'Views: Search': datum.VIEWS_SEARCH || 0
            })
          }));

        return new DataResponse(report);
      case 'reviews':
        const promises = locations.map(location =>
          // request and add the location info to the response
          this.client.request(location + '/reviews', account.token).then(r => ({...r, location})));
        // only reports with r.reviews (assert {} empty reports)
        const reviewsReports = (await Promise.all(promises)).filter((r: any) => r.reviews);

        report = reviewsReports.map((r: any) => r.reviews.filter(Boolean).map((datum: any) => {
          datum.location_id = r.location; // for join
          datum.date = new Date(datum.createTime).toISOString().substr(0, 10);

          return datum;
        })).reduce((a, b) => a.concat(b), []);

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: GoogleAccount): Promise<{ [key: string]: { accountId: string }[] }> {
    const accounts = account.myBusinessAccounts;
    if (!accounts) {
      return {};
    }

    const configs = accounts.map(a => ({accountId: a.id}));

    const tasks: Dictionary<Omit<LinkedInCompaniesReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
