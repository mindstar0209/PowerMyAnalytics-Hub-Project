import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {DataResponse} from '../base/data-response/data-response';
import {BadRequestError} from '../../utils/errors/errors';
import {Request} from 'express';
import {hourTime} from '../../../../shared/utils/date/date';
import {SchemaItem} from '../../utils/schema-maker/schema-maker';
import {CampaignMonitorAccount, CampaignMonitorOAuthProvider} from './campaignmonitor.oauth';
import {ConfigItem} from '../../../../shared/types/connector';
import {AccountsService} from '../../services/accounts.service';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

type CampaignMonitorType = 'lists' | 'campaigns' | 'automations';

export interface CampaignMonitorReportDataConfig extends ReportDataConfig {
  type: CampaignMonitorType;
  client_id: string;
  list_id?: string;
  campaign_id?: string;
  journey_id?: string;
}

export interface CampaignMonitorSubAccount {
  id: string;
  name: string;
  lists?: CampaignMonitorAccountsList[];
  campaigns?: CampaignMonitorAccountsCampaign[];
  journeys?: CampaignMonitorAccountsJourney[];
  currency: string;
  // timezone: string; not in normal form, investigate if needed
}

export interface CampaignMonitorAccountsList {
  id: string;
  name: string;
}

export interface CampaignMonitorAccountsCampaign {
  id: string;
  name: string;
  sent_date: string;
}

export interface CampaignMonitorAccountsJourney {
  id: string;
  name: string;
}

export class CampaignMonitorConnector extends DataConnector<CampaignMonitorAccount, CampaignMonitorOAuthProvider> {
  configMainKey = 'client_id';

  lifetimeReporting: any = {
    lists: ['date', ['list_id']],
    campaigns: ['date', ['campaign_id']],
    automations: ['date', ['automation_email_id']],
  };

  dataStudioConfig = {
    appsScriptId: '12K2mvK67UXnetAujqwE5wHbEa92H0RKR-IZcEKR3qoAtiKF8J7VY3LIn',
    deploymentId: 'AKfycbw0Kwc6VRuxbGKhTOgWWRZ9cKgJ7_dw-w741ya-gfDCxknWBYyIq0hr7tN2bCJqxnI',
    templateId: '1kfClYFsZT3wtIkB5hDq7v4nM6VNRtb-d'
  };

  reportTypes: CampaignMonitorType[] = ['lists', 'campaigns', 'automations'];
  optionalQueries = new Set(['automations']);

  constructor() {
    super('campaignmonitor', new CampaignMonitorOAuthProvider());
  }

  async schema(req?: Request, ttl: number = hourTime): Promise<SchemaItem[]> {
    const schema = await super.schema(req, ttl);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: CampaignMonitorSubAccount[] = (req as any).accountSnapshot.get('clients') || [];
      const accounts = allAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('You seem to not have access to one or more of these campaign monitor accounts');
      }

      this.accountSchemaCurrency(schema, accounts.map(a => a.currency));
    }

    return schema;
  }

  async getLists(client_id: string, token: Token): Promise<CampaignMonitorAccountsList[]> {
    const res = await this.provider.request(`clients/${client_id}/lists.json`, token, 'lists');
    return res.map((l: any) => ({id: l.ListID, name: l.Name}));
  }

  async getCampaigns(client_id: string, token: Token): Promise<CampaignMonitorAccountsCampaign[]> {
    const res = await this.provider.request(`clients/${client_id}/campaigns.json`, token, 'campaigns');
    return res.map((c: any) => ({id: c.CampaignID, name: c.Name, sent_date: c.SentDate}));
  }

  async getJourneys(client_id: string, token: Token): Promise<CampaignMonitorAccountsJourney[]> {
    const res = await this.provider.request(`clients/${client_id}/journeys.json`, token, 'journeys');
    return res.map((a: any) => ({id: a.JourneyID, name: a.Name}));
  }

  async clients(token: Token): Promise<CampaignMonitorSubAccount[]> {
    const clients = await this.provider.request(`clients.json`, token, 'clients');

    const clientsDetails = await Promise.all(clients.map(async (client: any) => {
      const details = await this.provider.request(`clients/${client.ClientID}.json`, token, 'client');

      const lists = await this.getLists(client.ClientID, token);
      const campaigns = await this.getCampaigns(client.ClientID, token);
      const journeys = await this.getJourneys(client.ClientID, token);

      return {
        id: client.ClientID,
        name: client.Name,
        lists,
        campaigns,
        journeys,
        currency: details.BillingDetails.Currency,
      }
    }));

    return clientsDetails as CampaignMonitorSubAccount[];
  }

  private accountName(account: CampaignMonitorSubAccount) {
    return account.name;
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

    await AccountsService.update(this.provider.id(account), {clients});
    return [{
      type: 'SELECT_SINGLE',
      name: this.configMainKey,
      displayName: 'Clients',
      helpText: 'Select the client you want to report on',
      options: clients.map(a => ({label: this.accountName(a), value: a.id}))
    }]
  }

  async reportData(account: CampaignMonitorAccount, dateRange: DateRange, config: CampaignMonitorReportDataConfig): Promise<DataResponse> {
    const today = new Date();

    const currentClient = account.clients ? account.clients.find(c => c.id === config.client_id) : undefined;

    let res: any, report: any[];
    switch (config.type) {
      case 'lists':
        // query one list
        res = await this.provider.request(`lists/${config.list_id}/stats.json`, account.token, 'lists');
        res.date = today;

        const currentList = currentClient ? (currentClient.lists || []).find(c => c.id === config.list_id) : undefined;
        res.list_name = currentList ? currentList.name : undefined;

        report = [res];
        return new DataResponse(report);
      case 'campaigns':
        // query one campaign
        res = await this.provider.request(`campaigns/${config.campaign_id}/summary.json`, account.token, 'campaigns');
        res.date = today;

        const currentCampaign = currentClient ? (currentClient.campaigns || []).find(c => c.id === config.campaign_id) : undefined;
        res.campaign_name = currentCampaign ? currentCampaign.name : undefined;
        res.sent_date = currentCampaign ? currentCampaign.sent_date : undefined;

        delete res.WebVersionTextURL;

        report = [res];
        return new DataResponse(report);
      case 'automations':
        // query one journey
        res = await this.provider.request(`journeys/${config.journey_id}.json`, account.token, 'automations');

        const journeyDimensions = {
          journey_name: res.Name,
          journey_status: res.Status,
          journey_trigger_type: res.TriggerType
        };

        report = res.Emails.map((e: any) => {
          e.email_id = e.EmailID;
          delete e.EmailID;
          e.email_name = e.Name;
          delete e.Name;

          return {
            date: today,
            automation: e,
            ...journeyDimensions
          }
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: CampaignMonitorAccount) {
    const clients = account.clients || [];

    const tasks: Dictionary<Omit<CampaignMonitorReportDataConfig, keyof ReportDataConfig>[]> = {};
    tasks.lists = clients.map(client => (client.lists || []).map(l => ({list_id: l.id, client_id: client.id})))
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    tasks.campaigns = clients.map(client => (client.campaigns || []).map(l => ({
      campaign_id: l.id,
      client_id: client.id
    })))
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    tasks.automations = clients.map(client => (client.journeys || []).map(l => ({
      journey_id: l.id,
      client_id: client.id
    })))
      .reduce((a: any[], b: any[]) => a.concat(b), []);

    return tasks;
  }
}
