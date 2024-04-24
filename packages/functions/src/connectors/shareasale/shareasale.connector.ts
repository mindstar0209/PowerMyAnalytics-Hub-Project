import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {DataResponse} from '../base/data-response/data-response';
import {ShareASaleAccount, ShareASaleOAuthProvider} from './shareasale.oauth';
import {TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SHARE_A_SALE_API_VERSION} from '../../constants';

const moment = require('moment-timezone');

type ShareASaleType = 'transactions' | 'balance' | 'progress' | 'progress_daily' | 'progress_lifetime';

export interface ShareASaleReportDataConfig extends ReportDataConfig {
  type: ShareASaleType;
}

export class ShareASaleConnector extends DataConnector<
  ShareASaleAccount,
  ShareASaleOAuthProvider,
  ShareASaleReportDataConfig
> {
  lifetimeReporting: any = {
    balance: ['date', [this.mainKey]],
  };

  onlyLastDay: TypedDictionary<ShareASaleType, number> = {progress_lifetime: 2}; // do not have values for today and yesterday

  childTables: TypedDictionary<ShareASaleType, ShareASaleType[]> = {
    progress: ['progress_daily', 'progress_lifetime'],
  };

  dateRangeSensitive = {
    // limit of 200 reports oer month. no limit on the date range
    transactions: Infinity,
    progress: Infinity,
    progress_daily: Infinity,
    progress_lifetime: Infinity,
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    adCost: ['ga_cost'],
    adClicks: ['Clicks'],
  };

  dataStudioConfig = {
    appsScriptId: '1XpTNLArdTiLY_qM7G5e2Sus7hFstJZRk6D0OUsFYPSRvdkRyGpbVF4A-',
    deploymentId: 'AKfycbyLETMhRLQdtDBzIJGFs0iWcIUrrGvsoO3qWuqh653c7Wt0qFfNG7YIMVMPX8SEnLnX',
    templateId: '7dae7143-f529-4d58-a361-755182b446b5',
  };

  reportTypes: ShareASaleType[] = ['transactions', 'balance', 'progress', 'progress_daily', 'progress_lifetime'];

  constructor() {
    super('shareasale', new ShareASaleOAuthProvider());
    this.init();
  }

  async reportData(
    account: ShareASaleAccount,
    dateRange: DateRange,
    config: ShareASaleReportDataConfig
  ): Promise<DataResponse> {
    // only tasker requests are allowed. only 200 reports per month
    if (config.fields) {
      return new DataResponse([]);
    }

    const startArray = toShortISO(dateRange.start).split('-');
    const endArray = toShortISO(dateRange.end).split('-');

    const start = `${startArray[1]}/${startArray[2]}/${startArray[0]}`;
    const end = `${endArray[1]}/${endArray[2]}/${endArray[0]}`;

    let req: DataResponse, res: any;
    switch (config.type) {
      case 'transactions':
        req = await this.provider.request(account.token, {
          action: 'transactiondetail',
          version: SHARE_A_SALE_API_VERSION,
          dateStart: start,
          dateEnd: end,
          merchantId: account.token.merchantId,
          token: account.token.token,
          format: 'csv',
        });

        res = req.data.map((datum: any) => {
          datum.date = datum.dateoftrans;
          delete datum.dateoftrans;
          delete datum.transdate;

          return datum;
        });

        return new DataResponse(res);
      case 'balance':
        req = await this.provider.request(account.token, {
          action: 'balance',
          version: SHARE_A_SALE_API_VERSION,
          merchantId: account.token.merchantId,
          token: account.token.token,
        });

        res = req.data;
        res[0].date = toShortISO(new Date());

        return new DataResponse(res);
      case 'progress':
      case 'progress_daily':
      case 'progress_lifetime':
        const numOfDays = moment(new Date(end)).diff(moment(new Date(start)), 'days');

        req = await this.provider.request(account.token, {
          action: 'weeklyprogress',
          version: SHARE_A_SALE_API_VERSION,
          dateStart: end,
          lengthofreport: numOfDays,
          merchantId: account.token.merchantId,
          token: account.token.token,
          format: 'csv',
        });

        const daily: any[] = [];
        const lifetime: any[] = [];
        req.data.forEach((datum: any) => {
          const date = datum.RepDate.split('/');
          datum.date = `${date[2]}-${date[0]}-${date[1]}`;
          delete datum.RepDate;

          Object.keys(datum).forEach(key => {
            datum[key] = datum[key].replace(',', '').replace('$', '').replace('(', '').replace(')', '');
          });

          datum.ga_cost = Number(datum.NetSales) + Number(datum.Commissions); // TODO remove when support calculated fields in GA

          daily.push({...datum, Affiliates_: datum.Affiliates, ActiveAffiliates_: datum.ActiveAffiliates}); // preserve old formulas names
          lifetime.push({
            date: datum.date,
            Affiliates_Lifetime: datum.Affiliates,
            ActiveAffiliates_Lifetime: datum.ActiveAffiliates,
          });
        });

        return new DataResponse({progress_daily: daily, progress_lifetime: lifetime});
      default:
        throw new Error('Must supply type');
    }
  }
}
