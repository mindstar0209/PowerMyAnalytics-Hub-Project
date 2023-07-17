import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {DataResponse} from '../base/data-response/data-response';
import {BadRequestError, UnrecoverableError} from '../../utils/errors/errors';
import {Request} from 'express';
import {toShortISO} from '../../../../shared/utils/date/date';
import {CampaignMonitorAccount, CampaignMonitorOAuthProvider} from './campaignmonitor.oauth';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {CampaignMonitorDimensionsReports} from './campaignmonitor.config';
import {accountsService, sql} from '../../services';

export type CampaignMonitorType =
  | 'lists'
  | 'segments'
  | 'campaigns'
  | 'automations'
  | 'lists_dimensions'
  | 'segments_dimensions'
  | 'campaigns_dimensions'
  | 'automations_dimensions';

export interface CampaignMonitorReportDataConfig extends ReportDataConfig {
  type: CampaignMonitorType;
  client_id: string;
  list_id?: string;
  segment_id?: string;
  campaign_id?: string;
  journey_id?: string;
}

export interface CampaignMonitorSubAccount {
  id: string;
  name: string;
  lists?: string[];
  segments?: string[];
  campaigns?: string[];
  journeys?: string[];
  currency: string;
  // timezone: string; not in normal form, investigate if needed
}

export class CampaignMonitorConnector extends DataConnector<CampaignMonitorAccount, CampaignMonitorOAuthProvider> {
  configMainKey = 'client_id';

  lifetimeReporting: any = {
    lists: ['date', ['list_id']],
    segments: ['date', ['segment_id']],
    campaigns: ['sent_date', ['campaign_id']],
    automations: ['date', ['automation_email_id']],
  };

  dateRangeInvariant = new Set<CampaignMonitorType>(CampaignMonitorDimensionsReports);
  tablesJoin = {
    lists: {
      lists_dimensions: {
        isUnique: true,
        keys: ['list_id'],
      },
    },
    segments: {
      segments_dimensions: {
        isUnique: true,
        keys: ['segment_id'],
      },
      lists_dimensions: {
        isUnique: true,
        keys: ['list_id'],
      },
    },
    campaigns: {
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    automations: {
      automations_dimensions: {
        isUnique: true,
        keys: ['journey_id'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['CAMPAIGN_MONITOR'],
    appsScriptId: '12K2mvK67UXnetAujqwE5wHbEa92H0RKR-IZcEKR3qoAtiKF8J7VY3LIn',
    deploymentId: 'AKfycbw0Kwc6VRuxbGKhTOgWWRZ9cKgJ7_dw-w741ya-gfDCxknWBYyIq0hr7tN2bCJqxnI',
    templateId: '7acd9951-eb7c-4897-b897-9596d638c86d',
  };

  reportTypes: CampaignMonitorType[] = [
    'lists',
    'campaigns',
    'automations',
    'lists_dimensions',
    'campaigns_dimensions',
    'automations_dimensions',
  ]; // 'segments', 'segments_dimensions', reports removed because of quota issues
  optionalQueries = new Set(['lists', 'segments', 'campaigns', 'automations']);

  constructor() {
    super('campaignmonitor', new CampaignMonitorOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: CampaignMonitorSubAccount[] = (req as any).accountSnapshot.get('clients') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError(
          'Can not access one or more of these campaign monitor accounts. Please reconnect. | '
        );
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    return schema;
  }

  async getLists(client_id: string, token: Token): Promise<any[]> {
    // https://www.campaignmonitor.com/api/clients/#getting-subscriber-lists
    return await this.provider.request(`clients/${client_id}/lists.json`, token, 'lists');
  }

  async getCampaigns(client_id: string, token: Token): Promise<any[]> {
    // https://www.campaignmonitor.com/api/clients/#getting-sent-campaigns
    return await this.provider.request(`clients/${client_id}/campaigns.json`, token, 'campaigns');
  }

  async getJourneys(client_id: string, token: Token): Promise<any[]> {
    // https://www.campaignmonitor.com/api/journeys/
    return await this.provider.request(`clients/${client_id}/journeys.json`, token, 'journeys');
  }

  async getSegments(client_id: string, token: Token): Promise<any[]> {
    // https://www.campaignmonitor.com/api/clients/#getting-segments
    return await this.provider.request(`clients/${client_id}/segments.json`, token, 'segments');
  }

  async clients(token: Token): Promise<CampaignMonitorSubAccount[]> {
    const clients = await this.provider.getClients(token);

    const clientsDetails = await Promise.all(
      clients.map(async (client: any) => {
        // https://www.campaignmonitor.com/api/clients/#getting-clients-details
        const details = await this.provider.request(`clients/${client.ClientID}.json`, token, 'client');

        const lists = (await this.getLists(client.ClientID, token)).map((l: any) => l.ListID);
        const campaigns = (await this.getCampaigns(client.ClientID, token)).map((a: any) => a.CampaignID);
        const journeys = (await this.getJourneys(client.ClientID, token)).map((a: any) => a.JourneyID);
        // const segments = (await this.getSegments(client.ClientID, token)).map((a: any) => a.SegmentID);

        return {
          id: client.ClientID,
          name: client.Name,
          lists,
          campaigns,
          journeys,
          segments: [], // remove unused segments because firebase doc size issue
          currency: details.BillingDetails ? details.BillingDetails.Currency : 'USD',
        };
      })
    );

    return clientsDetails as CampaignMonitorSubAccount[];
  }

  getConfigName(account: CampaignMonitorAccount, config: any) {
    const accounts = account.clients || [];
    const client = accounts.find(a => a.id === config[this.configMainKey]);
    if (!client) {
      return super.getConfigName(account, config);
    }

    return this.accountName(client);
  }

  async accountConfig(account: CampaignMonitorAccount): Promise<ConfigItem[]> {
    const clients = await this.clients(account.token);

    await accountsService.update(this.provider.id(account), {clients});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Clients',
        helpText: 'Select the client you want to report on',
        options: clients.map(a => ({label: this.accountName(a), value: a.id})),
      },
    ];
  }

  async reportData(
    account: CampaignMonitorAccount,
    dateRange: DateRange,
    config: CampaignMonitorReportDataConfig
  ): Promise<DataResponse> {
    const client = (account.clients || []).find(a => a.id === config.client_id);
    if (!client) {
      throw new UnrecoverableError('Client not found');
    }

    const today = toShortISO(new Date());

    let res: any, report: any[];
    switch (config.type) {
      case 'lists':
        // query one list
        // https://www.campaignmonitor.com/api/lists/#list-stats
        res = await this.provider.request(`lists/${config.list_id}/stats.json`, account.token, 'lists');
        res.date = today;

        report = [res];
        return new DataResponse(report);
      case 'segments':
        // query one segment
        // https://www.campaignmonitor.com/api/segments/#getting-segments-details
        res = await this.provider.request(`segments/${config.segment_id}.json`, account.token, 'segments');

        report = [
          {
            date: today,
            list_id: res.ListID,
            ActiveSubscribers: res.ActiveSubscribers,
          },
        ];

        return new DataResponse(report);
      case 'campaigns':
        // query one campaign
        // https://www.campaignmonitor.com/api/campaigns/#campaign-summary
        res = await this.provider.request(`campaigns/${config.campaign_id}/summary.json`, account.token, 'campaigns');
        res.date = today;
        res.campaign_id_helper = config.campaign_id; // campaign_id is common with campaigns and campaigns_dimensions tables, Campaigns_Sent is affected #3183

        // obtain campaign sent date (do not store during config, firebase document limit #2584)
        const campaignRaws = await sql.query(
          `SELECT * FROM campaignmonitor_campaigns_dimensions WHERE client_id="${config.client_id}" AND campaign_id="${config.campaign_id}"`
        );
        if (campaignRaws.length > 0) {
          res.sent_date = campaignRaws[0].sent_date;
        } else {
          const campaigns = await this.getCampaigns(config.client_id, account.token);
          res.sent_date = campaigns.find((c: any) => c.CampaignID === (config.campaign_id as string)).SentDate;
        }

        delete res.WebVersionURL;
        delete res.WebVersionTextURL;

        report = [res];
        return new DataResponse(report);
      case 'automations':
        // query one journey
        // https://www.campaignmonitor.com/api/journeys/#getting-journey-summary
        res = await this.provider.request(`journeys/${config.journey_id}.json`, account.token, 'automations');

        report = res.Emails.map((e: any) => {
          e.email_id = e.EmailID;
          delete e.EmailID;
          e.email_name = e.Name;
          delete e.Name;

          return {
            date: today,
            automation: e,
          };
        });

        return new DataResponse(report);
      case 'lists_dimensions':
        res = await this.getLists(config.client_id, account.token);

        report = res.map((l: any) => ({list_id: l.ListID, list_name: l.Name}));
        return new DataResponse(report);
      case 'segments_dimensions':
        res = await this.getSegments(config.client_id, account.token);

        report = res.map((a: any) => ({
          segment_id: a.SegmentID,
          segment_name: a.Title,
          list_id: a.ListID,
        }));
        return new DataResponse(report);
      case 'campaigns_dimensions':
        res = await this.getCampaigns(config.client_id, account.token);

        report = res.map((c: any) => ({
          campaign_id: c.CampaignID,
          campaign_name: c.Name,
          sent_date: c.SentDate,
          subject: c.Subject,
          WebVersionURL: c.WebVersionURL,
        }));
        return new DataResponse(report);
      case 'automations_dimensions':
        res = await this.getJourneys(config.client_id, account.token);

        report = res.map((a: any) => ({
          journey_id: a.JourneyID,
          journey_name: a.Name,
          journey_status: a.Status,
        }));
        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: CampaignMonitorAccount) {
    const clients = account.clients || [];

    const tasks: Dictionary<Omit<CampaignMonitorReportDataConfig, keyof ReportDataConfig>[]> = {};

    // dimensions tasks
    const configs = clients.map(a => ({client_id: a.id}));
    CampaignMonitorDimensionsReports.forEach(t => (tasks[t] = configs));

    console.log('tasks', tasks);
    // reports tasks
    tasks.lists = clients
      .map(client => (client.lists || []).map(l => ({list_id: l, client_id: client.id})))
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    // tasks.segments = clients.map(client => (client.segments || []).map(s => ({segment_id: s, client_id: client.id})))
    //   .reduce((a: any[], b: any[]) => a.concat(b), []);
    tasks.campaigns = clients
      .map(client => (client.campaigns || []).map(c => ({campaign_id: c, client_id: client.id})))
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    tasks.automations = clients
      .map(client => (client.journeys || []).map(j => ({journey_id: j, client_id: client.id})))
      .reduce((a: any[], b: any[]) => a.concat(b), []);

    console.log('tasks after queries', tasks);
    return tasks;
  }

  private accountName(account: CampaignMonitorSubAccount) {
    return account.name;
  }
}
