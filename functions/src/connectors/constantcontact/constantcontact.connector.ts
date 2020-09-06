import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {ConstantContactAccount, ConstantContactOAuthProvider} from './constantcontact.oauth';
import {Token} from 'simple-oauth2';
import {Task} from '../../background/tasker/tasker';
import * as adminTypes from 'firebase-admin';
import {retry} from '../../utils/retry/retry';
import {toShortISO} from '../../../../shared/utils/date/date';

type ConstantContactType = 'campaigns' | 'lists';

export interface ConstantContactReportDataConfig extends ReportDataConfig {
  type: ConstantContactType;
  campaign_id?: string;
}

export class ConstantContactConnector extends DataConnector<ConstantContactAccount, ConstantContactOAuthProvider> {
  lifetimeReporting: any = {
    campaigns: ['campaign_last_run_date', ['campaign_id']],
    lists: ['date', ['list_id'], true],
  };

  dataStudioConfig = {
    appsScriptId: '11ba5LGJmYQyipo5HHhbyQdcHIeDYS82IRlvaXJpGTXSlojdvswrDxwhK',
    deploymentId: 'AKfycbzwtBTyrAB3mfVq_9ksNOCwBPRiJkUsno57y0uNK5aEbFMlMzkQ6Tw',
    templateId: '4e040a01-6eb8-4659-9049-d3763c8d09b6'
  };

  reportTypes: ConstantContactType[] = ['campaigns', 'lists'];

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
    // For lifetime reports, this is "Today"
    const today: string = toShortISO(new Date());

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(`emailmarketing/campaigns/${config.campaign_id}`, account.token, 'campaigns');
        res = req.data as any;

        // unique clicks by link collection
        const clicksData: any = {};
        if (res.click_through_details) {
          res.click_through_details.forEach((link: any) => {
            clicksData[link.url] = link.click_count;
          });
        }

        report = [{
          date: today,
          campaign: {
            name: res.name,
            subject: res.subject,
            status: res.status,

            created_date: res.created_date,
            modified_date: res.modified_date,
            last_run_date: res.last_run_date,

            url: res.permalink_url,
          },
          unique_clicks_by_link: JSON.stringify(clicksData),
          ...res.tracking_summary
        }];

        return new DataResponse(report);
      case 'lists':
        req = await this.provider.request(`lists`, account.token, 'lists');
        res = req.data as any;

        report = res.map((datum: any) => {
          return {
            date: today,
            list: datum
          }
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply valid report type');
    }
  }

  canRun(task: Task, management: any): boolean {
    const counter = management.all || 0;
    return counter < 20; // 20 requests per second, 250,000 requests per day (all limits are per app)
  }

  localPreRun(task: Task, management: any): void {
    if (!management.all) {
      management.all = 0;
    }
    management.all++;
  }

  async preRun(task: Task, managerRef: adminTypes.database.Reference): Promise<void> {
    const counterRef = managerRef.child('all');
    const update = () => counterRef.transaction(c => (c || 0) + 1);
    await retry(update);
    return super.preRun(task, managerRef);
  }

  async postRun(task: Task, managerRef: adminTypes.database.Reference, tracker?: number) {
    const counterRef = managerRef.child('all');

    const update = () => counterRef.transaction(c => {
      const val = Math.max((c || 0) - 1, 0) || null;
      console.log('ConstantContact updating transaction', val);
      return val;
    });
    await retry(update);

    return super.postRun(task, managerRef, tracker);
  }

  async queries(account: ConstantContactAccount) {
    const campaigns = account.campaigns ? account.campaigns : [];

    const configs = [{[this.mainKey]: account.id}];

    return {
      campaigns: campaigns.map(c => ({campaign_id: c})),
      lists: configs
    };
  }
}
