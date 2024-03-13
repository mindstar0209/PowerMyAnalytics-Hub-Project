import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {LinkedInAccount} from '../linkedin/linkedin.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInRARAccount, LinkedInRAROAuthProvider} from './linkedinrar.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConfigItem} from '../../../../shared/types/connector';

type LinkedinRARType = 'businessManagerAccount' | 'campaigns';

export interface LinkedInRARReportDataConfig extends ReportDataConfig {
  type: LinkedinRARType;
  attributionLookBackWindow?: string;
  engagementType?: string;
  page?: string | number;
}

export interface LinkedInRARSubAccount {
  id: number;
  name: string;
}

export function formatDates(dateRange: DateRange, type: string) {
  let endDate: any;
  let startDate: any;
  if (type === 'businessManagerAccount') {
    // The number of days must be between 30 and 366
    endDate = new Date(dateRange.end.getTime());
    startDate = new Date(dateRange.start.getTime());

    const daysDifference = endDate - startDate;
    if (daysDifference < 30) {
      startDate = new Date(dateRange.end.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (daysDifference > 365) {
      // TODO split date range
      startDate = new Date(endDate.getTime() - 365 * 24 * 60 * 60 * 1000);
    }
  } else {
    // For campaign level metrics, the date range must be exact 365 days
    endDate = new Date(Date.now());
    startDate = new Date(endDate.getTime() - 365 * 24 * 60 * 60 * 1000);
  }
  const formattedStartDate = `start:(day:${startDate.getDate()},month:${
    startDate.getMonth() + 1
  },year:${startDate.getFullYear()})`;
  const formattedEndDate = `end:(day:${endDate.getDate()},month:${
    endDate.getMonth() + 1
  },year:${endDate.getFullYear()})`;

  return `(${formattedStartDate},${formattedEndDate})`;
}

export function buildParams(date: any, config: LinkedInRARReportDataConfig) {
  const dimensions =
    config.type === 'businessManagerAccount'
      ? 'List(BUSINESS_MANAGER_ACCOUNT)'
      : 'List(BUSINESS_MANAGER_ACCOUNT,ACCOUNT,CAMPAIGN_GROUP,CAMPAIGN)';
  const timeGranularity = config.type === 'businessManagerAccount' ? 'DAILY' : 'ALL';

  return {
    q: 'loggedInBusinessManagerAccount',
    dateRange: date,
    dimensions,
    timeGranularity,
    influenceLevel: 'ANY',
    attributionLookbackWindow:
      config.attributionLookBackWindow === undefined ? 'LAST_30_DAYS' : config.attributionLookBackWindow,
    engagementType: config.engagementType === undefined ? 'IMPRESSION' : config.engagementType,
    // account: TODO need to add this option when is available (15.3.24)
  };
}

export class LinkedInRARConnector extends DataConnector<LinkedInRARAccount, LinkedInRAROAuthProvider> {
  title = 'LinkedIn Enterprise';

  dontFetch = new Set<LinkedinRARType>(['campaigns']);
  tablesPriority = ['businessManagerAccount'];

  dataStudioConfig = {
    appsScriptId: '1sLVmrorJoLYD2dRsLV8k8C2gnrfklF-7tq_fZN1G8Dpx3vWfYGxkYK5C',
    deploymentId: 'AKfycbymHWL1imzyVH8UbcwQIPC3MOVYiypUPiyILgbLEO_TkTbX3fWNPe9KWWqixMlsTjs',
    templateId: '',
  };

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

  async reportData(
    account: LinkedInAccount,
    dateRange: DateRange,
    config: LinkedInRARReportDataConfig
  ): Promise<DataResponse> {
    let otherParams: any, res: any, req: any, report: any[];
    const date = formatDates(dateRange, config.type);
    const path = '/rest/revenueAttributionMetrics';

    switch (config.type) {
      case 'businessManagerAccount':
        otherParams = buildParams(date, config);
        req = await this.provider.request(path, account.token, config.type, otherParams);
        res = req.data.elements;

        report = res.map((datum: any) => {
          datum.startDate = this.dateString(datum.dateRange.start);
          datum.endDate = this.dateString(datum.dateRange.end);
          datum.currencyCode = datum.averageDealSize.currencyCode;
          datum.averageDealSize = Number(datum.averageDealSize.amount);
          datum.opportunityAmount = Number(datum.opportunityAmount.amount);
          datum.revenueWon = Number(datum.revenueWon.amount);
          datum.adSpend = Number(datum.adSpend.amount);

          delete datum.dateRange;
          delete datum.revenueAttributionMetricErrors;
          delete datum.revenueAttributionMetricWarnings;
          delete datum.groupByValues;

          return datum;
        });

        return new DataResponse(report);
      case 'campaigns':
        otherParams = buildParams(date, config);
        req = await this.provider.request(path, account.token, config.type, otherParams);
        res = req.data.elements;

        report = res.map((datum: any) => {
          datum.startDate = this.dateString(datum.dateRange.start);
          datum.endDate = this.dateString(datum.dateRange.end);

          datum.groupByValues.forEach((obj: any) => {
            const key = Object.keys(obj)[0];
            datum[key] = obj[key];
          });
          datum.currencyCode = datum.averageDealSize.currencyCode;
          datum.averageDealSize = Number(datum.averageDealSize.amount);
          datum.opportunityAmount = Number(datum.opportunityAmount.amount);
          datum.revenueWon = Number(datum.revenueWon.amount);
          datum.adSpend = Number(datum.adSpend.amount);

          delete datum.dateRange;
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

  buildAttributionWindows() {
    const attributionLookBackWindow: Dictionary<string> = {
      LAST_30_DAYS: '30 Day',
      LAST_60_DAYS: '60 Days',
      LAST_90_DAYS: '90 Days',
      LAST_180_DAYS: '180 Days',
    };
    const windows: Dictionary<string> = {'': 'Default - 30 Day', ...attributionLookBackWindow};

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
    // const accounts = await this.accounts(account.token);
    // update database with ad accounts with list of campaigns ids
    // await accountsService.update(this.provider.id(account), {accounts});

    const windows = this.buildAttributionWindows();
    const engagementType = this.engagementType();

    return [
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
        displayName: 'Action Attribution Windows',
        helpText: 'Select the attribution to report on',
        integrations: {
          ga: false,
        },
        options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
      },
    ];
  }

  queries(account: LinkedInRARAccount) {
    const configs = {[this.mainKey]: account.id, attribution_windows: '', engagementType: ''};

    const tasks: Dictionary<Omit<LinkedInRARReportDataConfig, keyof ReportDataConfig>[]> = {};
    tasks['businessManagerAccount'] = configs as any;

    return tasks;
  }
}
