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

type ConstantContactType = 'campaigns';

export interface ConstantContactReportDataConfig extends ReportDataConfig {
  type: ConstantContactType;
  campaign_id?: string;
}

export class ConstantContactConnector extends DataConnector<ConstantContactAccount, ConstantContactOAuthProvider> {
  lifetimeReporting: any = {
    campaigns: ['campaign_last_run_date', ['campaign_id']],
  };

  dataStudioConfig = {
    appsScriptId: '11ba5LGJmYQyipo5HHhbyQdcHIeDYS82IRlvaXJpGTXSlojdvswrDxwhK',
    deploymentId: 'AKfycbzwtBTyrAB3mfVq_9ksNOCwBPRiJkUsno57y0uNK5aEbFMlMzkQ6Tw',
    templateId: '0129fba8-ad8a-442b-b460-7e62f6e32d0a' // TODO tmp template
  };

  reportTypes: ConstantContactType[] = ['campaigns'];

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
      case 'campaigns':
        req = await this.provider.request(`emailmarketing/campaigns/${config.campaign_id}`, account.token, 'campaigns');
        res = req.data as any;

        report = [{
          date: today,
          campaign : {
            name: res.name,
            subject: res.subject,
            status: res.status,

            created_date: res.created_date,
            modified_date: res.modified_date,
            last_run_date: res.last_run_date,

            url: res.permalink_url,
          },
          ...res.tracking_summary
        }];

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
    if(!management.all) {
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
      console.log("ConstantContact updating transaction", val);
      return val;
    });
    await retry(update);

    return super.postRun(task, managerRef, tracker);
  }

  async queries(account: ConstantContactAccount) {
    const campaigns = account.campaigns ? account.campaigns : [];

    return {
      campaigns: campaigns.map(c => ({campaign_id: c})),
    };
  }
}
