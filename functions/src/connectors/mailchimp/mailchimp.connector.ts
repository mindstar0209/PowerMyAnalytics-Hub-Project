const Mailchimp = require('mailchimp-api-v3');
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {MailChimpAccount, MailChimpOAuthProvider} from './mailchimp.oauth';
import {AuthorizationError} from '../../utils/errors/errors';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';

type MailChimpType = 'lists' | 'campaigns' | 'unsubscribes' | 'automations' | 'automation_emails';

export interface MailChimpReportDataConfig extends ReportDataConfig {
  type: MailChimpType;
  campaign_id?: string;
  automation_id?: string;
}

export class MailChimpConnector extends DataConnector<MailChimpAccount> {
  type = 'mailchimp';
  title = 'Mailchimp';

  dateColumn = 'day';

  lifetimeReporting: any = { // TODO fix type
    campaigns: ['send_time', ['campaign_id']],
    lists: [this.dateColumn, ['list_id']],
    unsubscribes: [this.dateColumn, [this.dateColumn]],
    automations: ['start_time', ['automation_id']],
    automation_emails: ['start_time', ['email_id']],
  };

  includeQuery = false;
  dateSensitive = false;

  appsScriptIds = ['1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59CCould not refresh access token with7RTYwwCQyZzLEk'];
  dataStudioDeployment = 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI';

  constructor() {
    super('mailchimp', new MailChimpOAuthProvider());
  }

  private static getClient(account: MailChimpAccount) {
    console.info('Mailchimp Client Created', account);
    return new Mailchimp(account.token.access_token + '-' + account.metadata.dc);
  }

  private async request(client: any, path: string, count: number | null = null, objectName?: string, offset = 0): Promise<any> {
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
      if (objectName && count) {
        if (data[objectName].length === count) {
          const moreData = await this.request(client, path, count, objectName, offset + count);
          data[objectName] = data[objectName].concat(moreData[objectName]);
        }
        console.info('Got', data[objectName].length, objectName);
      }
      return data;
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

  // configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
  //   const superConfig = super.configData(userKey, accountId, profile, token);
  //
  //   const yearAgo = new Date(Date.now() - 1000 * 60 * 60 * 24 * 365);
  //   const client = MailChimpConnector.getClient(profile, token);
  //   return Promise.all([
  //     this.request(client, '/lists?fields=lists.id,lists.name', 1000, 'lists')
  //       .then(r => r.lists.map(l => ({id: l.id, name: l.name}))),
  //     this.request(client, '/campaigns?fields=campaigns.id,campaigns.settings.title&since_send_time=' + yearAgo.toISOString(), 1000, 'campaigns')
  //       .then(r => r.campaigns.map(c => ({id: c.id, name: c.settings.title}))),
  //     this.request(client, '/automations?fields=automations.id,automations.settings.title', 1000, 'automations')
  //       .then(r => r.automations.map(c => ({id: c.id, name: c.settings.title}))),
  //   ]).then(async ([lists, campaigns, automations]) => {
  //     const accountRef = this.accountRef(userKey, accountId);
  //
  //     await Promise.all([
  //       accountRef.child('lists').set(lists),
  //       accountRef.child('campaigns').set(campaigns),
  //       accountRef.child('automations').set(automations),
  //     ]);
  //
  //     return superConfig;
  //   });
  // }

  async reportData(account: MailChimpAccount, dateRange: DateRange, config: MailChimpReportDataConfig) {
    if ('fields' in config) {
      return [];
    }

    const client = MailChimpConnector.getClient(account);

    // For lifetime reports, this is "Today"
    const day: string = toShortISO(new Date());

    switch (config.type) {
      case 'lists':
        const lists = await this.request(client, '/lists?exclude_fields=lists._links,_links,total_items', 1000, 'lists');
        return lists.lists.map((c: any) => {
          const list_id = c.id;
          delete c.id;
          return {...c, day, list_id};
        });
      case 'campaigns':
        const report = await this.request(client, '/reports?exclude_fields=reports._links,reports.timeseries,_links,total_items', 1000, 'reports');
        return report.reports.map((c: any) => {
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
      case 'automations':
        const automations = await this.request(client, '/automations?exclude_fields=automations._links,_links,total_items', 1000, 'automations');
        return automations.automations.map((c: any) => {
          const automation_id = c.id;
          delete c.id;
          const automation_emails_sent = c.emails_sent;
          delete c.emails_sent;
          return {automation_id, day, ...c, automation_emails_sent};
        });
      case 'unsubscribes':
        const uReport = await this.request(client, 'reports/' + config.campaign_id + '/unsubscribed', 1000, 'unsubscribes');
        return uReport.unsubscribes.map((u: any) => ({
          campaign_id: u.campaign_id,
          day: u.timestamp.substr(0, 10),
          list_id: u.list_id,
          email: u.email_address,
          reason: u.reason
        }));
      case 'automation_emails':
        const eReport = await this.request(client, 'automations/' + config.automation_id + '/emails', 1000, 'emails');
        return eReport.emails.map((c: any) => {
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
      default:
        throw new Error('Must supply valid report type');
    }
  }

  async queries(account: MailChimpAccount) {
    const lists = account.lists ? account.lists : [];
    const campaigns = account.campaigns ? account.campaigns : [];
    const automations = account.automations ? account.automations : [];

    const queries = {
      lists: lists.length > 0 ? [{list_id: lists.map(c => c.id)}] : [],
      campaigns: campaigns.length > 0 ? [{campaign_id: campaigns.map(c => c.id)}] : [],
      automations: automations.length > 0 ? [{automation_id: automations.map(c => c.id)}] : [],
      unsubscribes: campaigns.map(c => ({campaign_id: c.id})),
      automation_emails: automations.map(a => ({automation_id: a.id})),
    };

    if (['admin', 'owner'].indexOf(account.metadata.role) === -1) {
      delete queries.unsubscribes;
    }

    return queries;
  }
}
