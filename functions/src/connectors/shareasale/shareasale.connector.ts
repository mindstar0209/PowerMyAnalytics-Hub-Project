import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {ShareASaleAccount, ShareASaleOAuthProvider} from './shareasale.oauth';
import moment = require('moment');

type ShareASaleType = 'transactions' | 'balance' | 'progress';
const ShareASaleTypes: ShareASaleType[] = ['transactions', 'balance', 'progress'];

interface ShareASaleReportDataConfig extends ReportDataConfig {
  type: ShareASaleType;
}

export class ShareASaleConnector extends DataConnector<ShareASaleAccount, ShareASaleOAuthProvider, ShareASaleReportDataConfig> {

  lifetimeReporting: any = {
    balance: ['date', ['account_id']]
  };
  googleAnalyticsConfig = {
    date: [this.dateColumn],
    // source: ['utm_source'],
    // medium: ['utm_medium'],
    // campaign: ['utm_campaign', 'campaign_name'],
    // adContent: ['utm_content', 'adgroup_name'],
    // adwordsCampaignID: ['campaign_eid'],
    // adwordsCriteriaID: ['ad_eid'],
    // adDestinationUrl: ['destination_url'],
    adCost: ['ga_cost'],
    adClicks: ['Clicks'],
    // impressions: ['impressions']
  };

  appsScriptIds = ['1XpTNLArdTiLY_qM7G5e2Sus7hFstJZRk6D0OUsFYPSRvdkRyGpbVF4A-'];
  dataStudioDeployment = 'AKfycbyLETMhRLQdtDBzIJGFs0iWcIUrrGvsoO3qWuqh653c7Wt0qFfNG7YIMVMPX8SEnLnX';

  constructor() {
    super('walmart', new ShareASaleOAuthProvider());
  }

  async reportData(account: ShareASaleAccount, dateRange: DateRange, config: ShareASaleReportDataConfig): Promise<DataResponse> {
    // only tasker requests are allowed. only 200 reports per month
    if (config.fields) {
      return new DataResponse([]);
    }

    const startArray = toShortISO(dateRange.start).split('-');
    const endArray = toShortISO(dateRange.end).split('-');

    const start = `${startArray[1]}/${startArray[2]}/${startArray[0]}`;
    const end = `${endArray[1]}/${endArray[2]}/${endArray[0]}`;

    let res;
    switch (config.type) {
      case 'transactions':
        res = await this.provider.request(account.token, {
          action: 'transactiondetail',
          version: 2.9,
          dateStart: start,
          dateEnd: end,
          merchantId: account.token.merchantId,
          token: account.token.token,
          format: 'csv'
        });

        return res.map((datum: any) => {
          datum.date = datum.dateoftrans;
          delete datum.dateoftrans;
          delete datum.transdate;

          return datum;
        });
      case 'balance':
        res = await this.provider.request(account.token, {
          action: 'balance',
          version: 2.9,
          merchantId: account.token.merchantId,
          token: account.token.token
        });

        res[0].date = new Date();
        return res;

      case 'progress':
        const numOfDays = moment(new Date(end)).diff(moment(new Date(start)), 'days');

        res = await this.provider.request(account.token, {
          action: 'weeklyprogress',
          version: 2.9,
          dateStart: end,
          lengthofreport: numOfDays,
          merchantId: account.token.merchantId,
          token: account.token.token,
          format: 'csv'
        });

        return res.map((datum: any) => {
          const date = datum.RepDate.split('/');
          datum.date = `${date[2]}-${date[0]}-${date[1]}`;
          delete datum.RepDate;

          Object.keys(datum).forEach(key => {
            datum[key] = datum[key]
              .replace(',', '')
              .replace('$', '')
          });

          datum.ga_cost = Number(datum.NetSales) + Number(datum.Commissions); // TODO remove when support calculated fields in GA

          return datum;
        });
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: ShareASaleAccount) {
    const configs = [{}];

    const tasks: Dictionary<Omit<ShareASaleReportDataConfig, keyof ReportDataConfig>[]> = {};
    ShareASaleTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
