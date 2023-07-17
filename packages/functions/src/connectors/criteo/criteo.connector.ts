import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {CriteoAccount, CriteoOAuthProvider} from './criteo.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';
import {
  criteoDimensions,
  criteoFieldsLegacyToAPI,
  criteoLiveBreakdowns,
  criteoMetrics,
  criteoRequiredDimensions,
  criteoRequiredMetrics,
} from './criteo.config';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {DataResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';
import {Request} from 'express';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';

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

  minTaskDays = 4; // Criteo data changes after some time

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: [],
    medium: [],
    campaign: ['Campaign_Name'],
    adCost: ['Cost'],
    adClicks: ['Clicks'],
    impressions: ['Impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1UaFyHZy0oPnz8S6eKXEk-mRk58lY5VF7h9gWPX8RD2PbOocHwv3KqvN1',
    deploymentId: 'AKfycbyHF6mUr1B4KKy1s51xAhrZJ7Gr5SAUieQrU6J8Y5q85D8oU3PA4ls',
    templateId: '1PHLCA79vpbcyIRYWsirnyr-I2WnnCEve',
  };

  reportTypes: CriteoType[] = ['campaigns'];

  fieldsMapper = new FieldsMapper(criteoFieldsLegacyToAPI);

  constructor() {
    super('criteo', new CriteoOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const currency = (req as any).accountSnapshot.get('currency');

      this.accountSchemaCurrency(schema, [currency]);
    }

    // add Live Breakdowns to schema
    criteoLiveBreakdowns.forEach(breakdown => {
      schema.push({
        name: breakdown,
        requestColumn: breakdown,
        tables: ['campaigns'],
        label: readableName(breakdown),
        description: `Statistics breakdown - ${breakdown}.`,
        dataType: 'STRING',
        live: true,
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: 'TEXT',
        },
      });
    });

    return schema;
  }

  async advertisers(token: Token): Promise<CriteoSubAccount[]> {
    // https://developers.criteo.com/marketing-solutions/reference/apiportfolioget
    const advertisers: any[] = (await this.provider.request('2023-04/advertisers/me', token, 'advertisers')).data;

    return advertisers.map(a => ({
      id: a.id,
      name: a.attributes.advertiserName,
    }));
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

    return [
      {
        type: 'SELECT_SINGLE',
        name: this.configMainKey,
        displayName: 'Advertiser',
        helpText: 'Select the Advertiser you want to report on',
        options: advertisers.map(a => ({label: this.adAccountName(a), value: a.id})),
      },
    ];
  }

  buildData(data: any[]) {
    return data.map(datum => {
      if (datum.Month) {
        // Month granularity
        datum.Month = datum.Month.substr(0, 7).replace('-', '');
      }

      return datum;
    });
  }

  async reportData(
    account: CriteoAccount,
    dateRange: DateRange,
    config: CriteoReportDataConfig
  ): Promise<DataResponse> {
    const {start, end} = dateRange;

    switch (config.type) {
      case 'campaigns':
        // TODO make formulas for new fields
        let availableDimensions = Array.from(criteoDimensions);
        if (config.fields) {
          // live requests
          availableDimensions = availableDimensions.concat(criteoLiveBreakdowns);
        }

        const dimensions = subsetFields(
          availableDimensions,
          this.fieldsMapper.translate(config.fields || []),
          criteoRequiredDimensions
        );
        const metrics = subsetFields(
          criteoMetrics,
          this.fieldsMapper.translate(config.fields || []),
          criteoRequiredMetrics
        );

        // https://developers.criteo.com/marketing-solutions/reference/getadsetreport
        const res = await this.provider.request('2023-04/statistics/report', account.token, 'report', 'POST', {
          advertiserIds: String(config.account_id),
          currency: account.currency,
          startDate: toShortISO(start),
          endDate: toShortISO(end),
          format: 'JSON',
          dimensions,
          metrics,
          // timezone: TODO add timezone selector, default to UTC
        });

        // translate fields to the old API names
        const report = this.fieldsMapper.buildData(res.Rows);

        return new DataResponse(this.buildData(report));
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: CriteoAccount) {
    const advertisers = account.advertisers || [];

    const configs = advertisers.map(a => ({
      account_id: a.id,
      Currency: account.currency, // must be called "Currency" like in the db
    }));

    const tasks: Dictionary<Omit<CriteoReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private adAccountName(adAccount: CriteoSubAccount) {
    return adAccount.name + ' (' + adAccount.id + ')';
  }
}
