import {DataResponse} from '../base/data-response/data-response';
import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {ConstantContactV3Account, ConstantContactV3OAuthProvider} from './constantcontactV3.oauth';

type ConstantContactType = 'campaigns' | 'lists';

export interface ConstantContactV3ReportDataConfig extends ReportDataConfig {
  type: ConstantContactType;
}

export class ConstantContactV3Connector extends DataConnector<ConstantContactV3Account, ConstantContactV3OAuthProvider> {
  lifetimeReporting: any = {
    lists: ['date', ['list_id'], true],
  };

  dateRangeInvariant = new Set<ConstantContactType>(['campaigns']); // retrieves top 500 campaigns

  dataStudioConfig = {
    appsScriptId: '11ba5LGJmYQyipo5HHhbyQdcHIeDYS82IRlvaXJpGTXSlojdvswrDxwhK',
    deploymentId: 'AKfycbzwtBTyrAB3mfVq_9ksNOCwBPRiJkUsno57y0uNK5aEbFMlMzkQ6Tw',
    templateId: '4e040a01-6eb8-4659-9049-d3763c8d09b6'
  };

  reportTypes: ConstantContactType[] = ['campaigns', 'lists'];

  constructor() {
    super('constantcontactV3', new ConstantContactV3OAuthProvider());
    this.init();
  }

  async reportData(account: ConstantContactV3Account, dateRange: DateRange, config: ConstantContactV3ReportDataConfig) {
    const today: string = toShortISO(new Date());

    let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'campaigns':
        req = await this.provider.request(`emailmarketing/campaigns/`, account.token, 'campaigns');
        res = req.data;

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
        // https://v3.developer.constantcontact.com/api_reference/index.html#!/Contact_Lists/getLists
        req = await this.provider.request('contact_lists', account.token, 'lists', {
          limit: 1000, // Users can have a maximum of 1,000 lists in their account -> no pagination, may need pagination in the future
          include_count: true,
          // include_membership_count: 'all', // valid values are 'all' or 'active', not sure which one we need, using default for now
        });
        res = req.data.lists;

        report = res.map((datum: any) => {
          return {
            date: today,
            list: { // preserve v2 fields names
              id: datum.list_id,
              name: datum.name,
              created_date: datum.created_at,
              modified_date: datum.updated_at,
              contact_count: datum.membership_count,
              description: datum.description,
              favorite: datum.favorite,
            }
          };
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply valid report type');
    }
  }
}
