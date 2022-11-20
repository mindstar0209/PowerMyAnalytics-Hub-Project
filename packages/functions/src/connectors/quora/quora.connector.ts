import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {QuoraAccount, QuoraOAuthProvider} from './quora.oauth';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Request} from 'express';
import {BadRequestError} from '../../utils/errors/errors';
import {
  quoraConversionTypes,
  quoraCurrencyFields,
  quoraFields,
  quoraMetrics,
  quoraRequiredFields,
} from './quora.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import * as url from 'url';
import {accountsService} from '../../services';

type QuoraType = 'daily' | 'non_daily';

export interface QuoraReportDataConfig extends ReportDataConfig {
  type: QuoraType;
  account_id: string;
  attribution_windows?: string;
  page?: string;
}

export interface QuoraSubAccount {
  id: string;
  name: string;
  campaigns?: QuoraAccountsCampaign[];
  currency: string;
}

export interface QuoraAccountsCampaign {
  id: string;
  name: string;
}

export class QuoraConnector extends DataConnector<QuoraAccount, QuoraOAuthProvider> {
  configMainKey = 'account_id';

  dontFetch = new Set(['non_daily']);

  tablesPriority = ['daily', 'non_daily'];

  dataStudioConfig = {
    appsScriptId: '1v3fVU7w_MV661U3kzf_OEqA04njCtKvLTJm5fqdVZDXMqn2TWtUbDvFw',
    deploymentId: 'AKfycbyIMmFN8Wq6L8cYOsxBmiTQN8iOcqHfIHmPQRvXXWm69e3WCcf_p1DEjc-oAtv7udFr',
    templateId: '0a4ce4e2-380e-41c4-9e6c-1a48965cec4a',
  };

  reportTypes: QuoraType[] = ['daily', 'non_daily'];

  constructor() {
    super('quora', new QuoraOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: QuoraSubAccount[] = (req as any).accountSnapshot.get('accounts') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these quora accounts. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    return schema;
  }

  async getCampaigns(account_id: string, token: Token): Promise<QuoraAccountsCampaign[]> {
    const res = await this.provider.requestSync(`accounts/${account_id}`, token, 'campaigns', {
      level: 'CAMPAIGN',
      fields: 'campaignId,campaignName',
    });

    return res.map((c: any) => ({id: c.campaignId, name: c.campaignName}));
  }

  async accounts(token: Token): Promise<QuoraSubAccount[]> {
    const accountsReq = await this.provider.request('accounts/', token, 'accounts');
    const accounts = accountsReq.data.data;

    const accountsDetails = await Promise.all(
      accounts.map(async (account: any) => {
        const currencyReq = await this.provider.request(`accounts/${account.accountId}`, token, 'accountCurrency', {
          level: 'ACCOUNT',
          fields: 'accountCurrency',
        });
        const currency = currencyReq.data.data[0].accountCurrency;

        const campaigns = await this.getCampaigns(account.accountId, token);

        return {
          id: String(account.accountId),
          name: account.accountName,
          campaigns,
          currency: currency,
        };
      })
    );

    return accountsDetails as QuoraSubAccount[];
  }

  getConfigName(account: QuoraAccount, config: any) {
    const accounts: QuoraSubAccount[] = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.accountName(adAccount);
  }

  buildAttributionWindows() {
    const click = {
      CLICK_28_DAY: '28 Days Click (live only)',
    };
    const view = {
      VIEW_1_DAY: '1 Days View (live only)',
    };

    const windows: Dictionary<string> = {'': 'Default - 28 Days Click + 1 Days View (db support)', ...click, ...view};

    return windows;
  }

  async accountConfig(account: QuoraAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    const windows = this.buildAttributionWindows();

    // update database with ad accounts with list of campaigns ids
    await accountsService.update(this.provider.id(account), {accounts});
    return [
      {
        type: 'SELECT_SINGLE',
        name: this.configMainKey,
        displayName: 'Accounts',
        helpText: 'Select the account you want to report on',
        options: accounts.map(a => ({label: this.accountName(a), value: a.id})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attribution_windows',
        displayName: 'Action Attribution Windows',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  // quora currencyFields are in local currency, in units of one ten-thousandth of the local base currency
  fixCurrencyFields(datum: any, currencyFields: string[]) {
    currencyFields.forEach(currencyField => {
      if (datum[currencyField]) {
        datum[currencyField] /= 10000;
      }
    });
  }

  reportLevel(fields: string[]): string {
    for (const level of ['AD', 'AD_SET', 'CAMPAIGN']) {
      if (quoraFields[level].filter(f => fields.includes(f)).length > 0) {
        // intersection check
        return level;
      }
    }
    return 'ACCOUNT';
  }

  async reportData(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams: any = {
      startDate: start,
      endDate: end,
    };

    config.attribution_windows = config.attribution_windows || '';
    const attributionWindows =
      config.attribution_windows === '' ? 'CLICK_28_DAY,VIEW_1_DAY' : config.attribution_windows;

    let fields;
    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'daily':
        if (!config.fields || (config.fields && config.fields.includes('date'))) {
          otherParams.granularity = 'DAY'; // if undefined it 'TOTAL'
        }

        fields = subsetFields(quoraMetrics, config.fields, quoraRequiredFields);

        req = await this.provider.request(
          config.page || `accounts/${config.account_id}`,
          account.token,
          'campaigns',
          {
            level: 'ACCOUNT',
            fields: fields.join(','),
            attributionWindows,
            conversionTypes: quoraConversionTypes.join(','),
            ...otherParams,
          },
          Boolean(config.page)
        );
        res = req.data.data;

        report = res.map((datum: any) => {
          datum.date = datum.startDate || start; // use start when non-daily
          delete datum.startDate;
          delete datum.endDate;

          this.fixCurrencyFields(datum, ['spend']); // only spend available in this report

          return datum;
        });

        return new DataResponse(report, req.extras);
      case 'non_daily':
        fields = subsetFields(
          quoraMetrics.concat(Object.values(quoraFields).reduce((a, b) => a.concat(b), [])),
          config.fields,
          quoraRequiredFields
        );

        req = await this.provider.request(
          config.page || `accounts/${config.account_id}`,
          account.token,
          'campaigns',
          {
            level: this.reportLevel(fields),
            fields: fields.join(','),
            attributionWindows,
            conversionTypes: quoraConversionTypes.join(','),
            ...otherParams,
          },
          Boolean(config.page)
        );
        res = req.data.data;

        report = res.map((datum: any) => {
          datum.date = start;

          this.fixCurrencyFields(datum, quoraCurrencyFields);

          const utm: any = {};
          const landingURL = datum.landingURL;
          // destination_url not always contains utm data. utm_source is required
          if (landingURL && landingURL.indexOf('utm_source') > -1) {
            const params = new url.URLSearchParams(url.parse(landingURL).query || undefined);
            utm.source = params.get('utm_source');
            utm.medium = params.get('utm_medium');
            utm.campaign = params.get('utm_campaign');
            utm.content = params.get('utm_content');
            utm.term = params.get('utm_term');
          }

          return {
            ...datum,
            utm,
          };
        });

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: QuoraAccount) {
    const adAccounts = account.accounts || [];

    const configs = adAccounts.map(a => ({account_id: a.id, attribution_windows: ''}));

    const tasks: Dictionary<Omit<QuoraReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private accountName(account: QuoraSubAccount) {
    return `${account.name} (${account.campaigns ? account.campaigns.length : 0} campaigns)`;
  }
}
