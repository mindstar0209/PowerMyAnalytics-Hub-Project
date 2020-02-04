import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {TaboolaAccount, TaboolaOAuthProvider} from './taboola.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {toShortISO} from '../../../../shared/utils/date/date';
import {taboolaBreakdowns} from './taboola.config';

type TaboolaType = 'campaigns' | 'countries' | 'sites' | 'platforms';

export interface TaboolaReportDataConfig extends ReportDataConfig {
  type: TaboolaType;
  account_id: string;
}

export interface TaboolaSubAccount {
  id: number;
  name: string;
  account_id: string;
  currency: string;
  type: string;
}

export class TaboolaConnector extends DataConnector<TaboolaAccount, TaboolaOAuthProvider, TaboolaReportDataConfig> {
  configMainKey = 'account_id';

  // dontFetch = new Set(['countries', 'sites', 'platforms']); // TODO

  dataStudioConfig = {
    appsScriptId: '1XsvnAhnp7l3X5Ie4A3YrybTtkLCgB46ISYDcjQBXkb54g7T3JsOjtSGl',
    deploymentId: '', // TODO
    templateId: '' // TODO
  };

  reportTypes: TaboolaType[] = ['campaigns', 'countries', 'sites', 'platforms'];

  constructor() {
    super('taboola', new TaboolaOAuthProvider());
  }

  async accounts(token: Token): Promise<TaboolaSubAccount[]> {
    const accountsReq = await this.provider.request('/backstage/api/1.0/users/current/allowed-accounts', token);
    const accounts = accountsReq.results;

    return accounts.map((a: any) => ({
      id: a.id,
      name: a.name,
      account_id: a.account_id,
      currency: a.currency,
      type: a.type
    }))
  }

  async accountConfig(account: TaboolaAccount): Promise<ConfigItem[]> {
    const accounts = await this.accounts(account.token);
    await AccountsService.update(this.provider.id(account), {accounts});

    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Accounts',
      helpText: 'Select the account you want to report on',
      options: accounts.map(a => ({label: a.name + ' (' + a.id + ')', value: a.account_id}))
    }]
  }

  async reportData(account: TaboolaAccount, dateRange: DateRange, config: TaboolaReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    const otherParams = {
      start_date: start,
      end_date: end
    };

    let res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        // campaign level data - daily
        res = await this.provider.request(`/backstage/api/1.0/${config.account_id}/reports/campaign-summary/dimensions/campaign_day_breakdown`, account.token, otherParams);

        report = res.results.map((datum: any) => {
          datum.campaign_id = datum.campaign;
          delete datum.campaign;
          delete datum.campaigns_num;

          return datum;
        });

        return new DataResponse(report);
      case 'countries':
      case 'sites':
      case 'platforms':
        // account level data - non daily
        res = await this.provider.request(`/backstage/api/1.0/${config.account_id}/reports/campaign-summary/dimensions/${taboolaBreakdowns[config.type]}`, account.token, otherParams);

        report = res.results.map((datum: any) => { // TODO remove after create table
          datum.date = start;

          return datum;
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: TaboolaAccount) {
    const accounts = account.accounts || [];

    const configs = accounts.map(a => ({account_id: a.account_id}));

    const tasks: Dictionary<Omit<TaboolaReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
