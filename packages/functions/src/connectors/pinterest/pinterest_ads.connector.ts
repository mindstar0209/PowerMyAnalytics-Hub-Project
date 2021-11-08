import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Request} from 'express';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {BadRequestError} from '../../utils/errors/errors';
import {Token} from 'simple-oauth2';
import {accountsService} from '../../services';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {pinterestAdsDateFields, pinterestAdsMicroCurrencyFields} from './pinterest.config';

type PinterestAdsType = 'campaigns' | 'ad_groups' | 'ads';

export interface PinterestAdsReportDataConfig extends ReportDataConfig {
  type: PinterestAdsType;
  advertiser_id: string;
  page?: any;
}

export interface PinterestAdsSubAccount {
  id: string;
  name: string;
  currency: string;
}

export class PinterestAdsConnector extends DataConnector<PinterestAccount, PinterestOAuthProvider, PinterestAdsReportDataConfig> {
  title = 'Pinterest Ads';

  configMainKey = 'advertiser_id';

  dateRangeInvariant = new Set<PinterestAdsType>(['campaigns', 'ad_groups', 'ads']);

  dataStudioConfig = {
    appsScriptId: '1ebTic9SRIblNdjRnjjoK-ViWZu-qiH6pFmpDYgieUNjHlXR1-oySdZlS', // TODO
    deploymentId: 'AKfycbxiXKruNDXjm6zseIFlJ-hnqbpY-LjGufHCyl1ThFzqAslQTwfRJ8k', // TODO
    templateId: '46f52e67-327c-4199-afc2-4cfba70fcadf' // TODO
  };

  reportTypes: PinterestAdsType[] = ['campaigns', 'ad_groups', 'ads'];

  constructor() {
    super('pinterest_ads', new PinterestOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: PinterestAdsSubAccount[] = (req as any).accountSnapshot.get('advertisers') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('You seem to not have access to one or more of these pinterest ads advertisers');
      }

      this.accountSchemaCurrency(schema, accounts.map(a => a.currency));
    }

    return schema;
  }

  async accounts(token: Token): Promise<PinterestAdsSubAccount[]> {
    const adAccountsReq = await this.provider.request(`ads/v4/advertisers`, token);

    const adAccounts = adAccountsReq.data;

    return adAccounts.filter((a: any) => a.status === 'ACTIVE').map((account: any) => {
      return {
        id: account.id,
        name: account.name,
        currency: account.currency,
      };
    });
  }

  getConfigName(account: PinterestAccount, config: any) {
    const accounts = account.advertisers || [];
    const adAccount = accounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: PinterestAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.accounts(account.token);

    await accountsService.update(this.provider.id(account), {advertisers: adAccounts});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Advertisers',
        helpText: 'Select the advertiser you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id
        }))
      }
    ];
  }

  async reportData(account: PinterestAccount, dateRange: DateRange, config: PinterestAdsReportDataConfig) {
    let req: DataResponse, res: any[] | any;

    const today = toShortISO(new Date());
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(`ads/v4/advertisers/${config.advertiser_id}/campaigns`, account.token, {
          page_size: 250,
          ...config.page
        });

        res = req.data.map((datum: any) => {
          datum.campaign_id = datum.id;
          delete datum.id;
          delete datum.tracking_urls;

          pinterestAdsDateFields.forEach(d => {
            datum[d] = datum[d] ? new Date(datum[d] * 1000) : null;
          });
          pinterestAdsMicroCurrencyFields.forEach(d => {
            datum[d] = datum[d] ? datum[d] / 1000000 : null;
          });

          return datum;
        });

        return new DataResponse(res, req.extras);
      case 'ad_groups':
        req = await this.provider.request('users/me/boards/feed/', account.token, {
          page_size: 150,
          ...config.page
        });

        res = req.data.map((datum: any) => {
          datum.date = today;
          datum.created_at = new Date(datum.created_at);
          datum.board_id = datum.id;
          delete datum.id;

          datum.url = datum.url ? 'https://www.pinterest.com' + datum.url : null;

          return datum;
        });

        return new DataResponse(res, req.extras);
      case 'ads':
        req = await this.provider.request('users/me/pins/', account.token, {
          page_size: 150,
          ...config.page
        });

        res = req.data.map((datum: any) => {
          datum.date = today;
          datum.created_at = new Date(datum.created_at);
          datum.pin_id = datum.id;

          return datum;
        });

        return new DataResponse(res, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: PinterestAccount) {
    const adAccounts = account.advertisers || [];

    const configs = adAccounts.map(a => ({advertiser_id: a.id}));

    const tasks: Dictionary<Omit<PinterestAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }

  private adAccountName(adAccount: PinterestAdsSubAccount) {
    return adAccount.name;
  }
}
