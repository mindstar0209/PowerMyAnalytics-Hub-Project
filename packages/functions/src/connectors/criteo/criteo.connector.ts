import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {CriteoAccount, CriteoOAuthProvider} from './criteo.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';
import {criteoDimensions, criteoMetrics, criteoRequiredFields, fieldsToCriteoMetrics} from './criteo.config';
import {fixKeysName} from '../../utils/fix-keys-name/fix-keys-name';
import {ConfigItem} from '../../../../shared/types/connector';
import {DataResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';

export type CriteoType = 'campaigns';

export interface CriteoReportDataConfig extends ReportDataConfig {
  type: CriteoType;
  account_id: number;
}

export interface CriteoSubAccount {
  id: number;
  name: string;
}

export class CriteoConnector extends DataConnector<CriteoAccount, CriteoOAuthProvider, CriteoReportDataConfig> {
  configMainKey = 'account_id';

  isCurrencySupported = true; // TODO remove after June 15 2021 and support using account currency by default

  minTaskDays = 4; // Criteo data changes after some time

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: [],
    medium: [],
    campaign: ['Campaign_Name'],
    adCost: ['Cost'],
    adClicks: ['Clicks'],
    impressions: ['Impressions']
  };

  dataStudioConfig = {
    appsScriptId: '1UaFyHZy0oPnz8S6eKXEk-mRk58lY5VF7h9gWPX8RD2PbOocHwv3KqvN1',
    deploymentId: 'AKfycbyHF6mUr1B4KKy1s51xAhrZJ7Gr5SAUieQrU6J8Y5q85D8oU3PA4ls',
    templateId: '1PHLCA79vpbcyIRYWsirnyr-I2WnnCEve'
  };

  reportTypes: CriteoType[] = ['campaigns'];

  constructor() {
    super('criteo', new CriteoOAuthProvider());
    this.init();
  }

  async advertisers(token: Token): Promise<CriteoSubAccount[]> {
    let advertisers: any [];
    if (token.credentials.currency) { // new users
      advertisers = (await this.provider.request('2021-01/advertisers/me', token, 'advertisers')).data;
      return advertisers.map(a => ({
        id: a.id,
        name: a.attributes.advertiserName
      }));
    } else { // TODO old users - remove after June 15 2021
      advertisers = await this.provider.request('marketing/v1/portfolio', token, 'advertisers');
      return advertisers.map(a => ({
        id: a.advertiserId,
        name: a.advertiserName
      }));
    }
  }

  getConfigName(account: CriteoAccount, config: any) {
    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === Number(config[this.configMainKey]));
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: CriteoAccount): Promise<ConfigItem[]> {
    const advertisers: any[] = await this.advertisers(account.token);
    await accountsService.update(this.provider.id(account), {advertisers});

    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Advertiser',
      helpText: 'Select the Advertiser you want to report on',
      options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id}))
    }];
  }

  dimensionsByFields(criteoFields?: string[]) {
    if (!criteoFields) {
      return ['AdvertiserId', 'CampaignId', 'Day'];
    }

    const dimensions = [];

    // map actual fields to criteo metric name
    const fieldsSet: Set<string> = new Set(criteoFields);

    // build dimensions array by asked fields
    if (fieldsSet.has('date')) {
      dimensions.push('Day');
    }
    if (fieldsSet.has('Month')) {
      if (fieldsSet.has('date')) {
        throw new Error('Combination of the fields month and date is not allowed');
      }
      dimensions.push('Month');
    }
    if (fieldsSet.has('Campaign_Name') || fieldsSet.has('Campaign_ID')) {
      dimensions.push('CampaignId');
    }
    dimensions.push('AdvertiserId');

    return dimensions;
  }

  // HH:mm:ss... MM/DD/YYYY
  buildCriteoDay(date: string) {
    const elements = date.split(' ')[1].split('/').map(e => e.length === 1 ? `0${e}` : e);
    return `${elements[2]}-${elements[0]}-${elements[1]}`;
  }

  buildData(row: any) {
    if (row.Day) {
      row.date = this.buildCriteoDay(row.Day);
      delete row.Day;
    }

    if (row.Month) { // Month granularity by name
      // TODO this returns the month in the current year. Figure out which year is this in
      row.Month = new Date(`15 ${row.Month}`).toISOString().substr(0, 7).replace('-', '');
    } else if (row.date) { // Day granularity
      row.Month = row.date.substr(0, 7).replace('-', '');
    }

    const data = fixKeysName(row);

    // Cast all metrics as numbers
    Object.keys(data).forEach(key => {
      if (!(criteoDimensions.has(key))) {
        data[key] = Number(data[key]);
      }
    });

    return data;
  }

  async reportData(account: CriteoAccount, dateRange: DateRange, config: CriteoReportDataConfig): Promise<DataResponse> {
    const {start, end} = dateRange;

    const reportTypeName = {
      campaigns: 'CampaignPerformance',
    };

    if (!(config.type in reportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    const fields = config.fields ? config.fields.map(f => fieldsToCriteoMetrics[f] ? fieldsToCriteoMetrics[f] : f) : undefined;
    const dimensions = this.dimensionsByFields(fields);
    const metrics = subsetFields(criteoMetrics, fields, criteoRequiredFields);

    // new customers requires adding 'legacy/' to the path while old ones do not
    // old API supports default currency, new API requires us to specify
    let path = 'marketing/v1/statistics';
    const reportedCurrency: Dictionary = {};
    if (account.currency) { // TODO change to this option only - after June 15 2021
      path = 'legacy/' + path;
      reportedCurrency.currency = account.currency;
    }

    const res = await this.provider.request(path, account.token, 'report', 'POST', {
      reportType: reportTypeName[config.type],
      ignoreXDevice: false,
      advertiserIds: config.account_id,
      startDate: toShortISO(start),
      endDate: toShortISO(end),
      dimensions,
      metrics,
      format: 'Json',
      ...reportedCurrency
    });

    return new DataResponse(res.Rows.map(this.buildData.bind(this)));
  }

  queries(account: CriteoAccount) {
    const advertisers = account.advertisers || [];

    let configs: any;
    if (account.currency) {
      configs = advertisers.map(a => ({
        account_id: a.id,
        Currency: account.currency
      }));
    } else { // TODO old users - remove after June 15 2021
      configs = advertisers.map(a => ({account_id: a.id}));
    }

    const tasks: Dictionary<Omit<CriteoReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private adAccountName(adAccount: CriteoSubAccount) {
    return adAccount.name + ' (' + adAccount.id + ')';
  }
}
