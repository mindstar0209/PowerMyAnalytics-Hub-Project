import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {MailChimpAccount, MailChimpOAuthProvider} from './mailchimp.oauth';
import {AuthorizationError} from '../../utils/errors/errors';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO, yearTime} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {Task} from '../../background/tasker/tasker';
import * as admin from 'firebase-admin';

const Mailchimp = require('mailchimp-api-v3');

interface MailchimpEntity {
  id: string;
  name: string;
}

type MailChimpType = 'lists' | 'list_growth' | 'campaigns' | 'unsubscribes' | 'automations' | 'automation_emails';

export interface MailChimpReportDataConfig extends ReportDataConfig {
  type: MailChimpType;
  list_id?: string;
  campaign_id?: string;
  automation_id?: string;
}

export class MailChimpConnector extends DataConnector<MailChimpAccount> {
  type = 'mailchimp';
  title = 'Mailchimp Analytics';

  dateColumn = 'day';

  lifetimeReporting: any = {
    campaigns: ['send_time', ['campaign_id']],
    lists: [this.dateColumn, ['list_id']],
    unsubscribes: [this.dateColumn, [this.dateColumn]],
    automations: ['start_time', ['automation_id']],
    automation_emails: ['start_time', ['email_id']],
  };

  tasksIncludeQuery = false;

  dontFetch = new Set<MailChimpType>(['list_growth']);

  dateRangeSensitive = false;

  reportTypes: MailChimpType[] = ['campaigns', 'lists', 'list_growth', 'unsubscribes', 'automations', 'automation_emails'];

  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI',
    templateId: '1VOUWrOT4KhzxkaBd_p0B1zLzL48KNkSu'
  };

  constructor() {
    super('mailchimp', new MailChimpOAuthProvider());
  }

  private static getClient(account: MailChimpAccount) {
    console.info('Mailchimp Client Created', account);
    return new Mailchimp(account.token.access_token + '-' + account.metadata.dc);
  }

  private async requestSync(client: any, path: string, count: number | null = null, objectName?: string): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.request(client, path, count, objectName, pagination.page);
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? response.extras[0] as PaginationComplexResponse : null;
    }

    return data;
  }

  private async request(client: any, path: string, count: number | null = null, objectName?: string, offset = 0): Promise<DataResponse> {
    let newPath = path;
    if (count) {
      newPath += newPath.includes('?') ? '&' : '?';
      newPath += 'count=' + count;
      if (offset) {
        newPath += '&offset=' + offset;
      }
    }

    console.info('Mailchimp Request', newPath);

    try {
      const data = await client.get({path: newPath});
      const extras = [];

      if (objectName && count && data[objectName].length === count) {
        extras.push(new PaginationComplexResponse(offset + count));
      }
      return new DataResponse(objectName ? data[objectName] : data, extras);
    } catch (e) {
      console.error(e);
      if (e.status === 401 ||
        e.status === 403) { // User Disabled, Permissions
        throw new AuthorizationError(`${e.title} - ${e.detail}`);
      } else {
        throw e;
      }
    }
  }

  async getLists(client: any): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(client, '/lists?fields=lists.id,lists.name', 1000, 'lists');
    return res.map((l: any) => ({id: l.id, name: l.name}));
  }

  async getCampaigns(client: any): Promise<MailchimpEntity[]> {
    const yearAgo = new Date(Date.now() - yearTime);
    const res = await this.requestSync(client, '/campaigns?fields=campaigns.id,campaigns.settings.title&since_send_time=' + yearAgo.toISOString(), 1000, 'campaigns');
    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }

  async getAutomations(client: any): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(client, '/automations?fields=automations.id,automations.settings.title', 1000, 'automations');
    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }

  async accountConfig(account: MailChimpAccount): Promise<ConfigItem[]> {
    const config = super.accountConfig(account);

    const client = MailChimpConnector.getClient(account);

    const [lists, campaigns, automations] = await Promise.all([
      this.getLists(client),
      this.getCampaigns(client),
      this.getAutomations(client),
    ]);

    await AccountsService.update(this.provider.id(account), {lists, campaigns, automations});

    return config;
  }


  async reportData(account: MailChimpAccount, dateRange: DateRange, config: MailChimpReportDataConfig) {
    if (config.type !== 'list_growth' && 'fields' in config) {
      return new DataResponse([]);
    }

    const client = MailChimpConnector.getClient(account);

    // For lifetime reports, this is "Today"
    const day: string = toShortISO(new Date());

    switch (config.type) {
      case 'lists':
        const lists = await this.request(client, '/lists?exclude_fields=lists._links,_links,total_items', 1000, 'lists', config.page || 0);
        const listsData = lists.data.map((c: any) => {
          const list_id = c.id;
          delete c.id;
          return {...c, day, list_id};
        });
        return new DataResponse(listsData, lists.extras);
      case 'list_growth':
        const growth = await this.request(client, '/lists/' + config.list_id + '/growth-history?exclude_fields=history._links', 1000, 'history', config.page || 0);

        // get list name
        const list = account.lists ? account.lists.find(l => l.id === config.list_id) : undefined;
        const listName = list ? list.name : undefined;

        const grothData = growth.data.map((c: any) => {
          c.day = c.month + '-01';
          c.month = c.month.split('-').join('');
          c.list_name = listName;
          return c;
        });
        return new DataResponse(grothData, growth.extras);
      case 'campaigns':
        const reports = await this.request(client, '/reports?exclude_fields=reports._links,reports.timeseries,_links,total_items', 1000, 'reports', config.page || 0);
        const reportsData = reports.data.map((c: any) => {
          const campaign_id = c.id;
          delete c.id;
          return {
            campaign_id,
            day,
            recipients: {
              recipient_count: c.opens.open_rate ? Math.round(c.opens.unique_opens / c.opens.open_rate) : 0
            },
            ...c,
            send_time: new Date(c.send_time)
          }
        });
        return new DataResponse(reportsData, reports.extras);

      case 'automations':
        const automations = await this.request(client, '/automations?exclude_fields=automations._links,_links,total_items', 1000, 'automations', config.page || 0);
        const automationsData = automations.data.map((c: any) => {
          const automation_id = c.id;
          delete c.id;
          const automation_emails_sent = c.emails_sent;
          delete c.emails_sent;
          return {automation_id, day, ...c, automation_emails_sent};
        });
        return new DataResponse(automationsData, automations.extras);

      case 'unsubscribes':
        const uReport = await this.request(client, 'reports/' + config.campaign_id + '/unsubscribed', 1000, 'unsubscribes', config.page || 0);
        const uReportData = uReport.data.map((u: any) => ({
          campaign_id: u.campaign_id,
          day: u.timestamp.substr(0, 10),
          list_id: u.list_id,
          email: u.email_address,
          reason: u.reason
        }));
        return new DataResponse(uReportData, uReport.extras);

      case 'automation_emails':
        const eReport = await this.request(client, 'automations/' + config.automation_id + '/emails', 1000, 'emails', config.page || 0);
        const eReportData = eReport.data.map((c: any) => {
          const email_id = c.id;
          delete c.id;
          delete c.workflow_id; // Just another name for automation id
          const automation_emails_sent = c.emails_sent;
          delete c.emails_sent;
          return {
            automation_id: config.automation_id,
            email_id,
            day,
            ...c,
            automation_emails_sent,
            send_time: new Date(c.send_time)
          };
        });
        return new DataResponse(eReportData, eReport.extras);

      default:
        throw new Error('Must supply valid report type');
    }
  }

  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    const counterRef = managerRef.child(task.refId);
    await counterRef.transaction(c => (c || 0) + 1);
    return super.preRun(task, managerRef);
  }

  async postRun(task: Task, managerRef: admin.database.Reference, tracker?: number) {
    const counterRef = managerRef.child(task.refId);
    await counterRef.transaction(c => Math.max((c || 0) - 1, 0) || null);
    return super.postRun(task, managerRef, tracker);
  }

  async queries(account: MailChimpAccount) {
    const lists = account.lists ? account.lists : [];
    const campaigns = account.campaigns ? account.campaigns : [];
    const automations = account.automations ? account.automations : [];

    const queries = {
      lists: lists.length > 0 ? [{list_id: lists.map(c => c.id)}] : [],
      campaigns: campaigns.length > 0 ? [{campaign_id: campaigns.map(c => c.id)}] : [],
      automations: automations.length > 0 ? [{automation_id: automations.map(c => c.id)}] : [],
      list_growth: lists.map(c => ({list_id: c.id})),
      unsubscribes: campaigns.map(c => ({campaign_id: c.id})),
      automation_emails: automations.map(a => ({automation_id: a.id})),
    };

    if (['admin', 'owner'].indexOf(account.metadata.role) === -1) {
      delete queries.unsubscribes;
    }

    return queries;
  }
}
