import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {LinkedInAccount} from '../linkedin/linkedin.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInRARAccount, LinkedInRAROAuthProvider} from './linkedinrar.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '../../../../shared/types/connector';

export type LinkedinRARType = 'businessManagerAccount' | 'campaigns';

export interface LinkedInRARReportDataConfig extends ReportDataConfig {
  type: LinkedinRARType;
  account_id: string;
  attributionLookBackWindow?: string;
  engagementType?: string;
  page?: string | number;
}

export interface LinkedInRARSubAccount {
  id: number;
  name: string;
}

export class LinkedInRARConnector extends DataConnector<LinkedInRARAccount, LinkedInRAROAuthProvider> {
  title = 'LinkedIn Business Manager';
  configMainKey = 'account_id';
  dontFetch = new Set<LinkedinRARType>(['campaigns']);
  tablesPriority = ['businessManagerAccount', 'campaigns'];

  dataStudioConfig = {
    appsScriptId: '1sLVmrorJoLYD2dRsLV8k8C2gnrfklF-7tq_fZN1G8Dpx3vWfYGxkYK5C',
    deploymentId: 'AKfycbymHWL1imzyVH8UbcwQIPC3MOVYiypUPiyILgbLEO_TkTbX3fWNPe9KWWqixMlsTjs',
    templateId: 'd0148240-6b7a-4225-9cd7-a96199faeee7',
  };

  reportTypes: LinkedinRARType[] = ['businessManagerAccount', 'campaigns'];

  constructor() {
    super('linkedinrar', new LinkedInRAROAuthProvider());
    this.init();
  }

  dateString(dateObj: any) {
    // output: date as YYYY-MM-DD
    const {year, month, day} = dateObj;
    const d_day = Number(day) < 10 ? '0' + Number(day) : day;
    const d_month = Number(month) < 10 ? '0' + Number(month) : month;
    return `${year}-${d_month}-${d_day}`;
  }

  buildAttributionWindows() {
    const attributionLookBackWindow: Dictionary<string> = {
      LAST_30_DAYS: '30 Day',
      LAST_60_DAYS: '60 Days',
      LAST_90_DAYS: '90 Days',
      LAST_180_DAYS: '180 Days',
    };
    const windows: Dictionary<string> = {'': 'Default - 180 Days', ...attributionLookBackWindow};

    return windows;
  }

  engagementType() {
    const engagementType: Dictionary<string> = {
      IMPRESSION: 'per Impression',
      CLICK: 'per Click',
    };
    const engagement: Dictionary<string> = {'': 'Default - IMPRESSION ', ...engagementType};

    return engagement;
  }

  async accountConfig(account: LinkedInRARAccount): Promise<ConfigItem[]> {
    // TODO implement when sub account will be available
    const accounts = this.provider.id(account).split('-').pop();
    // update database with ad accounts with list of campaigns ids
    // await accountsService.update(this.provider.id(account), {accounts});

    const windows = this.buildAttributionWindows();
    const engagementType = this.engagementType();

    return [
      {
        type: 'SELECT_SINGLE',
        name: this.configMainKey,
        displayName: 'Ad Accounts',
        helpText: 'Select the account you want to report on',
        options: [accounts].map((a: any) => ({label: 'LinkedIn Account', value: a})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'engagementType',
        displayName: 'Engagement For Attribution Windows',
        helpText: 'Select the Engagement for report',
        options: Object.entries(engagementType).map(([value, label]) => ({label: label, value})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'attribution_windows',
        displayName: 'Lookback window',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  async reportData(
    account: LinkedInAccount,
    dateRange: DateRange,
    config: LinkedInRARReportDataConfig
  ): Promise<DataResponse> {
    let otherParams: any, res: any, req: any, report: any[];
    const date = this.provider.formatDates(dateRange, config.type);
    const path = '/rest/revenueAttributionMetrics';

    switch (config.type) {
      case 'businessManagerAccount':
        otherParams = this.provider.buildParams(date, config);
        req = await this.provider.request(path, account.token, config.type, otherParams);
        res = req.data.elements;

        report = res.map((datum: any) => {
          datum.date = this.dateString(datum.dateRange.start);
          datum.endDate = this.dateString(datum.dateRange.end);
          datum.currencyCode = datum.averageDealSize.currencyCode;
          datum.pipelineAmount = Number(datum.opportunityAmount.amount);
          datum.revenueWon = Number(datum.revenueWon.amount);
          datum.adSpend = Number(datum.adSpend.amount);

          delete datum.dateRange;
          delete datum.averageDealSize;
          delete datum.revenueAttributionMetricErrors;
          delete datum.revenueAttributionMetricWarnings;
          delete datum.groupByValues;

          return datum;
        });

        return new DataResponse(report);
      case 'campaigns':
        otherParams = this.provider.buildParams(date, config);
        req = await this.provider.request(path, account.token, config.type, otherParams);
        res = req.data.elements;
        console.log(res);
        report = res.map((datum: any) => {
          datum.date = this.dateString(datum.dateRange.start);
          datum.endDate = this.dateString(datum.dateRange.end);

          datum.groupByValues.forEach((obj: any) => {
            const key = Object.keys(obj)[0];
            datum[key] = obj[key];
          });
          datum.currencyCode = datum.averageDealSize.currencyCode;
          datum.pipelineAmount = Number(datum.opportunityAmount.amount);
          datum.revenueWon = Number(datum.revenueWon.amount);
          datum.adSpend = Number(datum.adSpend.amount);

          delete datum.dateRange;
          delete datum.averageDealSize;
          delete datum.groupByValues;
          delete datum.revenueAttributionMetricErrors;
          delete datum.revenueAttributionMetricWarnings;

          return datum;
        });
        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  // TODO implement when be relevant
  // async accounts(token: Token): Promise<LinkedInRARSubAccount[]> {
  //   return this.provider.requestSync('/rest/adAccounts', token, 'accounts', {}, {});
  // }

  queries(account: LinkedInRARAccount) {
    const configs = {account_id: account.id, attributionLookBackWindow: '', engagementType: ''};

    const tasks: Dictionary<Omit<LinkedInRARReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = [configs]));

    return tasks;
  }
}
