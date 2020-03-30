import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {QuoraAccount, QuoraOAuthProvider} from './quora.oauth';
import {AccountsService} from '../../services/accounts.service';
import {ConfigItem} from '../../../../shared/types/connector';
import {hourTime} from '../../../../shared/utils/date/date';
import {SchemaItem} from '../../utils/schema-maker/schema-maker';
import {Request} from 'express';
import {BadRequestError} from '../../utils/errors/errors';

type QuoraType = 'daily' | 'non_daily';

export interface QuoraReportDataConfig extends ReportDataConfig {
  type: QuoraType;
  account_id: string;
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

  // dontFetch = new Set(['non_daily']);

  tablesPriority = ['daily', 'non_daily'];

  dataStudioConfig = {
    appsScriptId: '1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ', // TODO
    deploymentId: 'AKfycby4GYbWLHFffVCJemsBODSnz2aCHycxK2Vgx66K7nCuXbSArUFanWAGzWui0ZAxHqLA', // TODO
    templateId: '8e08939a-774c-4c79-a3ce-cbed63be65a0' // TODO
  };

  reportTypes: QuoraType[] = ['daily', 'non_daily'];

  constructor() {
    super('quora', new QuoraOAuthProvider());
  }

  async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, ttl);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountId = config[this.configMainKey];
      console.log('relevantAccountId', relevantAccountId);

      const accounts = (req as any).accountSnapshot.get('accounts') || [];
      const account = accounts.filter(({id}: any) => id === relevantAccountId);
      if (!account) {
        throw new BadRequestError('You seem to not have access to this quora account');
      }

      const currency = account.currency || 'USD';

      schema.forEach(f => {
        if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
          f.semantics.semanticType = `CURRENCY_${currency}`
        }
      });
    }

    return schema;
  }

  async getCampaigns(account_id: string, token: Token): Promise<QuoraAccountsCampaign[]> {
    const res = await this.provider.requestSync(`accounts/${account_id}`, token, 'campaigns', {
      fields: 'campaignId,campaignName', // TODO make const of campaign fields for reporting
      level: 'CAMPAIGN'
    });

    return res.map((c: any) => ({id: c.campaignId, name: c.campaignName}));
  }

  async accounts(token: Token): Promise<QuoraSubAccount[]> {
    const accountsReq = await this.provider.request(`accounts/`, token, 'accounts');
    const accounts = (accountsReq.data as any).data;

    const accountsDetails = await Promise.all(accounts.map(async (account: any) => {
      const currencyReq = await this.provider.request(`accounts/${account.accountId}`, token, 'accountCurrency', {
        fields: 'accountCurrency',
        level: 'ACCOUNT'
      });
      const currency = (currencyReq.data as any).data[0].accountCurrency;

      const campaigns = await this.getCampaigns(account.accountId, token);

      return {
        id: account.accountId,
        name: account.accountName,
        campaigns,
        currency: currency,
      }
    }));

    return accountsDetails as QuoraSubAccount[];
  }

  private accountName(account: QuoraSubAccount) {
    return `${account.name} (${account.campaigns ? account.campaigns.length : 0} campaigns)`
  }

  getConfigName(account: QuoraAccount, config: any) {
    const accounts: QuoraSubAccount[] = account.accounts || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.accountName(adAccount);
  }

  async accountConfig(account: QuoraAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);

    // update database with ad accounts with list of campaigns ids
    await AccountsService.update(this.provider.id(account), {accounts});
    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map(a => ({label: this.accountName(a), value: a.id}))
    }]
  }

  async reportData(account: QuoraAccount, dateRange: DateRange, config: QuoraReportDataConfig): Promise<DataResponse> {
    // use adAccount timezone
    // const timezone = adAccount.timezone;
    // const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
    // const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'daily':
        req = await this.provider.request(config.page || `accounts/`, account.token, 'campaigns');
        res = (req.data as any);

        report = res;

        return new DataResponse(report, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: QuoraAccount) {
    const adAccounts = account.accounts || [];

    const configs = adAccounts.map(a => ({account_id: a.id}));

    const tasks: Dictionary<Omit<QuoraReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
