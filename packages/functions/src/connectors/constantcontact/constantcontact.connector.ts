import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Task} from '../../background/tasker/tasker';
import {ConstantContactAccount, ConstantContactOAuthProvider} from './constantcontact.oauth';

type ConstantContactType = 'campaigns' | 'campaigns_dimensions' | 'lists' | 'contacts';

export interface ConstantContactReportDataConfig extends ReportDataConfig {
  type: ConstantContactType;
  page?: any;
}

export class ConstantContactConnector extends DataConnector<ConstantContactAccount, ConstantContactOAuthProvider> {
  wwwConnectorId = 'constant-contact';

  lifetimeReporting: any = {
    campaigns: ['campaign_last_run_date', ['campaign_id']],
    lists: ['date', ['list_id'], true],
    contacts: ['date', ['account_id']],
  };

  dateRangeInvariant = new Set<ConstantContactType>(['campaigns_dimensions']);

  tablesJoin = {
    campaigns: {
      campaigns_dimensions: {
        isUnique: true,
        keys: ['campaign_id', 'account_id'],
      },
    },
  };

  dataStudioConfig = {
    sourceNames: ['CONSTANT_CONTACT'],
    appsScriptId: '11ba5LGJmYQyipo5HHhbyQdcHIeDYS82IRlvaXJpGTXSlojdvswrDxwhK',
    deploymentId: 'AKfycbzwtBTyrAB3mfVq_9ksNOCwBPRiJkUsno57y0uNK5aEbFMlMzkQ6Tw',
    templateId: '4d5e562b-309e-4993-9e53-24f5388c5907',
  };

  reportTypes: ConstantContactType[] = ['campaigns', 'campaigns_dimensions', 'lists', 'contacts'];

  constructor() {
    super('constantcontact', new ConstantContactOAuthProvider());
    this.init();
  }

  async reportData(account: ConstantContactAccount, dateRange: DateRange, config: ConstantContactReportDataConfig) {
    const today: string = toShortISO(new Date());

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        // retrieves top 500 campaigns
        // https://v3.developer.constantcontact.com/api_reference/index.html#!/Email_Reporting/getAllBulkEmailCampaignSummaries
        req = await this.provider.request(
          'reports/summary_reports/email_campaign_summaries',
          account.token,
          'campaigns',
          {
            limit: 500,
            ...config.page,
          }
        );

        res = req.data.bulk_email_campaign_summaries;

        report = res.map((datum: any) => {
          if (datum.unique_counts) {
            // preserve metrics from v2
            datum.unique_counts.unsubscribes = datum.unique_counts.optouts;
            datum.unique_counts.spam_count = datum.unique_counts.abuse;

            delete datum.unique_counts.optouts;
            delete datum.unique_counts.abuse;
            delete datum.unique_counts.not_opened; // V2 formula
          }

          return {
            date: today,
            campaign: {
              id: datum.campaign_id,
              last_run_date: datum.last_sent_date,
            },
            ...datum.unique_counts,
          };
        });

        report.push({date: toShortISO(new Date(0))}); // force lifetime table to behave as dateInv table (only one entity per campaign stored)

        return new DataResponse(report, req.extras);
      case 'campaigns_dimensions':
        // https://v3.developer.constantcontact.com/api_reference/index.html#!/Email_Campaigns/retrieveEmailCampaignsUsingGET
        req = await this.provider.request('emails', account.token, 'campaigns_dimensions', {
          limit: 500,
          ...config.page,
        });

        res = req.data.campaigns;

        report = res.map((datum: any) => {
          return {
            campaign: {
              id: datum.campaign_id,
              name: datum.name,
              status: datum.current_status,
              created_date: datum.created_at,
              modified_date: datum.updated_at,
              type: datum.type,
            },
          };
        });

        return new DataResponse(report, req.extras);
      case 'lists':
        // https://v3.developer.constantcontact.com/api_reference/index.html#!/Contact_Lists/getLists
        req = await this.provider.request('contact_lists', account.token, 'lists', {
          limit: 1000,
          include_count: true,
          // include_membership_count: 'all', // valid values are 'all' or 'active', not sure which one we need, using default for now
          ...config.page,
        });
        res = req.data.lists;

        report = res.map((datum: any) => {
          return {
            date: today,
            list: {
              // preserve v2 fields names
              id: datum.list_id,
              name: datum.name,
              created_date: datum.created_at,
              modified_date: datum.updated_at,
              contact_count: datum.membership_count,
              description: datum.description,
              favorite: datum.favorite,
            },
          };
        });

        return new DataResponse(report, req.extras);
      case 'contacts':
        // https://v3.developer.constantcontact.com/api_reference/index.html#!/Contacts/getContacts
        req = await this.provider.request('contacts', account.token, 'contacts', {
          // status: 'all', // optional parameter to investigate if numbers don't match.
          include_count: true,
        });
        res = req.data.contacts_count;

        report = [
          {
            date: today,
            contacts_count: res,
          },
        ];

        return new DataResponse(report);
      default:
        throw new Error('Must supply valid report type');
    }
  }

  // https://v3.developer.constantcontact.com/api_guide/rate_limits.html
  canRun(task: Task, management: any): boolean {
    const counter = management.all || 0;
    return counter < 4; // 4 requests per second, 10,000 requests per day (all limits are per API Key)
  }

  localPreRun(task: Task, management: any, exists = false): void {
    if (!management.all) {
      management.all = 0;
    }
    management.all++;
  }

  queries(account: ConstantContactAccount) {
    if (!account.migrated) {
      // for V2 accounts
      return {};
    }

    return super.queries(account);
  }
}
