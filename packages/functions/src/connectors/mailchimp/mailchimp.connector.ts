import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {MailChimpAccount, MailChimpOAuthProvider} from './mailchimp.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO, yearTime} from '../../../../shared/utils/date/date';
import {ConfigItem} from '../../../../shared/types/connector';
import {mailchimpListRates} from './mailchimp.config';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {accountsService} from '../../services';

interface MailchimpEntity {
  id: string;
  name: string;
}

type MailChimpType =
  | 'lists'
  | 'list_growth'
  | 'campaigns'
  | 'campaigns_dimensions'
  | 'unsubscribes'
  | 'automations'
  | 'automation_emails'
  | 'landing_pages'
  | 'customer_journeys';

export interface MailChimpReportDataConfig extends ReportDataConfig {
  type: MailChimpType;
  list_id?: string;
  campaign_id?: string;
  automation_id?: string;
  customer_journey_id?: string;
}

export class MailChimpConnector extends DataConnector<MailChimpAccount, MailChimpOAuthProvider> {
  type = 'mailchimp';
  title = 'Mailchimp Analytics';

  isCurrencySupported = true;

  dateColumn = 'day';

  reportTypes: MailChimpType[] = [
    'campaigns',
    'campaigns_dimensions',
    'lists',
    'list_growth',
    'unsubscribes',
    'automations',
    'automation_emails',
    'landing_pages',
    'customer_journeys',
  ];
  tablesPriority = ['campaigns', 'lists', 'customer_journeys', 'automations'];
  noQueriesCustomErrors = {
    unsubscribes: 'Only "admin" or "owner" mailchimp accounts can view unsubscribes.',
  };

  lifetimeReporting: any = {
    campaigns: ['send_time', ['campaign_id']],
    lists: [this.dateColumn, ['list_id']],
    unsubscribes: [this.dateColumn, [this.dateColumn]],
    landing_pages: [this.dateColumn, ['landing_page_id']],
  };

  tasksIncludeQuery = false;
  dateRangeInvariant = new Set<MailChimpType>([
    'campaigns_dimensions',
    'list_growth',
    'automations',
    'automation_emails',
    'customer_journeys',
  ]);

  tablesJoin = {
    campaigns: {
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
  };

  tasksManagementParallelCounter = 10;

  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI',
    templateId: 'a13b9d87-266a-4260-97e4-576a4ca01c34',
  };

  constructor() {
    super('mailchimp', new MailChimpOAuthProvider());
    this.init();
  }

  async getLists(client: any): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(client, '/lists?fields=lists.id,lists.name', 1000, 'lists');
    return res.map((l: any) => ({id: l.id, name: l.name}));
  }

  async getCampaigns(client: any): Promise<MailchimpEntity[]> {
    const yearAgo = new Date(Date.now() - yearTime);
    const res = await this.requestSync(
      client,
      '/campaigns?fields=campaigns.id,campaigns.settings.title&since_send_time=' + yearAgo.toISOString(),
      1000,
      'campaigns'
    );
    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }

  async getAutomations(client: any): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(
      client,
      '/automations?fields=automations.id,automations.settings.title',
      1000,
      'automations'
    );
    return res.map((c: any) => ({id: c.id, name: c.settings.title}));
  }
  async getCustomerJourneys(client: any): Promise<MailchimpEntity[]> {
    const res = await this.requestSync(
      client,
      '/customer-journeys/journeys?fields=journeys.id,journeys.journey_name',
      1000,
      'journeys'
    );
    return res.map((c: any) => ({id: c.id, name: c.journey_name}));
  }

  async accountConfig(account: MailChimpAccount, isTasker = false): Promise<ConfigItem[]> {
    const config = super.accountConfig(account);

    if (isTasker) {
      const client = MailChimpOAuthProvider.getClient(account);

      const [lists, campaigns, automations, customerJourneys] = await Promise.all([
        this.getLists(client),
        this.getCampaigns(client),
        this.getAutomations(client),
        this.getCustomerJourneys(client),
      ]);

      await accountsService.update(this.provider.id(account), {lists, campaigns, automations, customerJourneys});
    }

    return config;
  }

  async reportData(account: MailChimpAccount, dateRange: DateRange, config: MailChimpReportDataConfig) {
    if ('fields' in config) {
      return new DataResponse([]);
    }

    const timezone = account.timezone;
    const client = MailChimpOAuthProvider.getClient(account);

    // For lifetime reports, this is "Today"
    const day: string = toShortISO(new Date());

    switch (config.type) {
      case 'lists':
        const lists = await this.provider.request(
          client,
          '/lists?exclude_fields=lists.modules,lists._links,_links,total_items',
          1000,
          'lists',
          config.page || 0
        );
        const listsData = lists.data.map((c: any) => {
          const list_id = c.id;
          delete c.id;
          if ('stats' in c) {
            // Divide rates by 100
            mailchimpListRates.filter(n => c.stats[n]).forEach(n => (c.stats[n] /= 100));
          }
          return {...c, day, list_id, [this.mainKey]: account.id};
        });
        return new DataResponse(listsData, lists.extras);
      case 'list_growth':
        const growth = await this.provider.request(
          client,
          '/lists/' + config.list_id + '/growth-history?exclude_fields=history._links',
          1000,
          'history',
          config.page || 0
        );

        // get list name
        const list = account.lists ? account.lists.find(l => l.id === config.list_id) : undefined;
        const listName = list ? list.name : undefined;

        const growthData = growth.data.map((c: any) => {
          c.month = c.month.split('-').join('');
          c.name = listName;
          c.stats_member_count = c.subscribed;
          delete c.subscribed;
          return c;
        });
        return new DataResponse(growthData, growth.extras);
      case 'campaigns':
        const reports = await this.provider.request(
          client,
          '/reports?exclude_fields=reports._links,reports.timeseries,_links,total_items',
          1000,
          'reports',
          config.page || 0
        );
        const reportsData = reports.data.map((c: any) => {
          const campaign_id = c.id;
          delete c.id;

          if (c.list_stats) {
            c.list_stats.open_rate /= 100;
            c.list_stats.click_rate /= 100;
          }

          let send_time;
          if (c.send_time.charAt(0) === '-') {
            // mailchimp-32823450 campaign send time start with '-' #1030
            send_time = null;
          } else {
            // empty send time
            send_time = c.send_time !== '' ? new Date(c.send_time) : null;
          }

          return {
            campaign_id,
            day,
            recipients: {
              recipient_count: c.opens.open_rate ? Math.round(c.opens.unique_opens / c.opens.open_rate) : 0,
            },
            ...c,
            send_time,
            [this.mainKey]: account.id,
          };
        });

        return new DataResponse(reportsData, reports.extras, timezone);

      case 'campaigns_dimensions':
        const campaigns = await this.provider.request(
          client,
          '/campaigns?exclude_fields=campaigns.emails_sent,campaigns.recipients,campaigns.variate_settings,campaigns.rss_opts,campaigns.ab_split_opts,campaigns.social_card,campaigns.report_summary,campaigns._links,campaigns.delivery_status,_links,total_items',
          1000,
          'campaigns',
          config.page || 0
        );
        const campaignsData = campaigns.data.map((c: any) => {
          c.campaign_id = c.id;
          c.campaign_title = c.settings.title;
          c.subject_line = c.settings.subject_line;
          c.preview_text = c.settings.preview_text;
          c.from_name = c.settings.from_name;
          c.reply_to = c.settings.reply_to;
          c.tracking_google_analytics = c.tracking.google_analytics;
          c.tracking_clicktale = c.tracking.clicktale;
          delete c.id;
          delete c.settings;
          delete c.tracking;

          let send_time;
          if (c.send_time.charAt(0) === '-') {
            // mailchimp-32823450 campaign send time start with '-' #1030
            send_time = null;
          } else {
            // empty send time
            send_time = c.send_time !== '' ? new Date(c.send_time) : null;
          }

          return {
            ...c,
            send_time,
            [this.mainKey]: account.id,
          };
        });

        return new DataResponse(campaignsData, campaigns.extras, timezone);
      case 'automations':
        const automations = await this.provider.request(
          client,
          '/automations?exclude_fields=automations._links,_links,total_items',
          1000,
          'automations',
          config.page || 0
        );
        const automationsData = automations.data.map((c: any) => {
          const automation_id = c.id;
          delete c.id;
          const automation_emails_sent = c.emails_sent;
          delete c.emails_sent;
          return {automation_id, day, ...c, automation_emails_sent, [this.mainKey]: account.id};
        });
        return new DataResponse(automationsData, automations.extras);

      case 'unsubscribes':
        const uReport = await this.provider.request(
          client,
          'reports/' + config.campaign_id + '/unsubscribed',
          1000,
          'unsubscribes',
          config.page || 0
        );
        const uReportData = uReport.data.map((u: any) => ({
          campaign_id: u.campaign_id,
          day: u.timestamp.substr(0, 10),
          list_id: u.list_id,
          email: u.email_address,
          reason: u.reason,
        }));
        return new DataResponse(uReportData, uReport.extras);

      case 'automation_emails':
        const eReport = await this.provider.request(
          client,
          'automations/' + config.automation_id + '/emails',
          1000,
          'emails',
          config.page || 0
        );
        const eReportData = eReport.data.map((c: any) => {
          const email_id = c.id;
          delete c.id;
          delete c.workflow_id; // Just another name for automation id
          const automation_emails_sent = c.emails_sent;
          delete c.emails_sent;
          delete c._links;
          return {
            automation_id: config.automation_id,
            email_id,
            day,
            ...c,
            automation_emails_sent,
            send_time: c.send_time !== '' ? new Date(c.send_time) : null,
          };
        });
        return new DataResponse(eReportData, eReport.extras, timezone);

      case 'customer_journeys':
        const cjReport = await this.provider.request(
          client,
          'customer-journeys/journeys/' +
            config.customer_journey_id +
            '/steps?exclude_fields=steps.action_details.email._links,steps.action_settings',
          1000,
          'steps',
          config.page || 0
        );
        const cjReportData = cjReport.data
          .filter((step: any) => step.step_type === 'action-send_email')
          .map((c: any) => c.action_details.email)
          .map((c: any) => {
            const email_id = c.id;
            delete c.id;
            delete c.type; // alias for step.step_type
            const automation_emails_sent = c.emails_sent;
            delete c.emails_sent;

            return {
              customer_journey_id: config.customer_journey_id,
              email_id,
              day,
              ...c,
              automation_emails_sent,
              send_time: c.send_time !== '' ? new Date(c.send_time) : null,
            };
          });
        return new DataResponse(cjReportData, cjReport.extras, timezone);

      case 'landing_pages':
        const reporting = await this.provider.request(
          client,
          '/reporting/landing-pages?exclude_fields=landing_pages._links,landing_pages.signup_tags,landing_pages.timeseries,total_items,_links',
          1000,
          'landing_pages',
          config.page || 0
        );

        const landingPagesData: any = reporting.data.map((l: any) => {
          const landing_page_id = l.id;
          const landing_page_name = l.name;
          delete l.id;
          delete l.name;

          return {
            day,
            landing_page_id,
            landing_page_name,
            ...l,
            [this.mainKey]: account.id,
          };
        });

        return new DataResponse(landingPagesData, reporting.extras, timezone);
      default:
        throw new Error('Must supply valid report type');
    }
  }

  queries(account: MailChimpAccount) {
    const lists = account.lists ? account.lists : [];
    const campaigns = account.campaigns ? account.campaigns : [];
    const automations = account.automations ? account.automations : [];
    const customerJourneys = account.customerJourneys ? account.customerJourneys : [];

    const queries: Dictionary = {
      lists: [{[this.mainKey]: account.id}],
      campaigns: [{[this.mainKey]: account.id}],
      campaigns_dimensions: [{[this.mainKey]: account.id}],
      automations: [{[this.mainKey]: account.id}],
      list_growth: lists.map(c => ({list_id: c.id})),
      unsubscribes: campaigns.map(c => ({campaign_id: c.id})),
      automation_emails: automations.map(a => ({automation_id: a.id})),
      landing_pages: [{[this.mainKey]: account.id}],
      customer_journeys: customerJourneys.map(c => ({customer_journey_id: c.id})),
    };

    if (['admin', 'owner'].indexOf(account.metadata.role) === -1) {
      delete queries.unsubscribes;
    }

    return queries;
  }

  private async requestSync(
    client: any,
    path: string,
    count: number | null = null,
    objectName?: string
  ): Promise<any[]> {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    let data: any[] = [];
    while (pagination) {
      const response: DataResponse = await this.provider.request(client, path, count, objectName, pagination.page);
      data = data.concat(response.data);

      pagination = response.extras.length > 0 ? (response.extras[0] as PaginationComplexResponse) : null;
    }

    return data;
  }
}
