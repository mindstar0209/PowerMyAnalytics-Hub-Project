import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {ConstantContactAccount, ConstantContactOAuthProvider} from './constantcontact.oauth';
import {Token} from 'simple-oauth2';

type ConstantContactType = 'campaigns' | 'campaigns_dimensions';

export interface ConstantContactReportDataConfig extends ReportDataConfig {
  type: ConstantContactType;
  campaign_id?: string;
}

export class ConstantContactConnector extends DataConnector<ConstantContactAccount, ConstantContactOAuthProvider> {
  lifetimeReporting: any = {
    campaigns: ['date', ['campaign_id']],
  };
  dateRangeInvariant = new Set<ConstantContactType>(['campaigns_dimensions']);

  tablesJoin = {
    campaigns: {
      campaigns_dimensions: {
        keys: ['campaign_id']
      }
    }
  };

  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk', // TODO
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI', // TODO
    templateId: 'b3903003-304b-4d24-aa3e-8aaa22c17920' // TODO
  };

  reportTypes: ConstantContactType[] = ['campaigns', 'campaigns_dimensions'];

  constructor() {
    super('constantcontact', new ConstantContactOAuthProvider());
  }

  async getCampaigns(token: Token) {
    const res = await this.provider.requestSync('emailmarketing/campaigns', token, 'campaigns_list');
    return res.map((c: any) => c.id);
  }

  async accountConfig(account: ConstantContactAccount): Promise<ConfigItem[]> {
    const config = super.accountConfig(account);

    const campaigns = await this.getCampaigns(account.token);

    await AccountsService.update(this.provider.id(account), {campaigns});

    return config;
  }


  async reportData(account: ConstantContactAccount, dateRange: DateRange, config: ConstantContactReportDataConfig) {
    const today = new Date();

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns_dimensions':
        req = await this.provider.request(`emailmarketing/campaigns/${config.campaign_id}`, account.token, 'campaigns');
        res = req.data as any;

        report = [{
          campaign : {
            name: res.name,
            subject: res.subject,
            status: res.status,

            created_date: res.created_date,
            modified_date: res.modified_date,
            last_run_date: res.last_run_date,

            url: res.permalink_url,
          }
        }];

        return new DataResponse(report);
      case 'campaigns':
        req = await this.provider.request(`emailmarketing/campaigns/${config.campaign_id}/tracking/reports/summary`, account.token, 'campaigns');
        res = req.data as any;

        res.date = today;

        report = [res];

        return new DataResponse(report);
      default:
        throw new Error('Must supply valid report type');
    }
  }

  async queries(account: ConstantContactAccount) {
    const campaigns = account.campaigns ? account.campaigns : [];

    return {
      campaigns: campaigns.map(c => ({campaign_id: c.id})),
      campaigns_dimensions: campaigns.map(c => ({campaign_id: c.id})),
    };
  }
}
