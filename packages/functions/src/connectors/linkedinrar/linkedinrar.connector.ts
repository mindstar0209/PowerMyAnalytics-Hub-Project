import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {LinkedInAccount} from '../linkedin/linkedin.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInRARAccount, LinkedInRAROAuthProvider} from './linkedinrar.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Token} from 'simple-oauth2';
import {ConfigItem} from '../../../../shared/types/connector';
import {accountsService} from '../../services';

type LinkedinRARType = 'businessManagerAccount' | 'campaign';

export interface LinkedInRARReportDataConfig extends ReportDataConfig {
  type: LinkedinRARType;
  attributionLookbackWindow?: string;
  engagementType?: string;
  page?: string | number;
}

export interface LinkedInRARSubAccount {
  id: number;
  name: string;
}

function formatDates(dateRange: DateRange, type: string) {
  let startDate;
  const endDate = {
    day: dateRange.end.getDate(),
    month: dateRange.end.getMonth() + 1,
    year: dateRange.end.getFullYear(),
  };
  if (type === 'businessManagerAccount') {
    startDate = {
      day: dateRange.start.getDate(),
      month: dateRange.start.getMonth() + 1,
      year: dateRange.start.getFullYear(),
    };
  } else {
    startDate = {
      day: dateRange.start.getDate(),
      month: dateRange.start.getMonth() + 1,
      year: dateRange.start.getFullYear() - 1,
    };
  }
  return `(start:(day:${startDate.day},month:${startDate.month.toString()},year:${startDate.year}),end:(day:${
    endDate.day
  },month:${endDate.month.toString()},year:${endDate.year}))`;
}

function builtParams(date: any, config: LinkedInRARReportDataConfig) {
  console.log();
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
      config.attributionLookbackWindow === undefined ? 'LAST_30_DAYS' : config.attributionLookbackWindow,
    engagementType: config.engagementType === undefined ? 'IMPRESSION' : config.engagementType,
    // account: TODO need to add this option when is available (15.3.24)
  };
}

export class LinkedInRARConnector extends DataConnector<LinkedInRARAccount, LinkedInRAROAuthProvider> {
  title = 'LinkedIn RAR';

  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: '',
  };

  constructor() {
    super('linkedinrar', new LinkedInRAROAuthProvider());
    this.init();
  }

  dateString(year: string, month: string, day: string) {
    // output: date as YYYY-MM-DD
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
        otherParams = builtParams(date, config);
        req = await this.provider.request(path, account.token, config.type, {
          ...otherParams,
        });

        res = req.data.elements;

        report = res.map((datum: any) => {
          datum.date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );
          datum.endDate = this.dateString(datum.dateRange.end.year, datum.dateRange.end.month, datum.dateRange.end.day);
          delete datum.dateRange;
          delete datum.revenueAttributionMetricErrors;
          delete datum.revenueAttributionMetricWarnings;
          delete datum.groupByValues;
          return datum;
        });

        return new DataResponse(report);
      case 'campaign':
        otherParams = builtParams(date, config);
        req = await this.provider.request(path, account.token, config.type, {
          ...otherParams,
        });

        res = req.data.elements;

        report = res.map((datum: any) => {
          datum.date = this.dateString(
            datum.dateRange.start.year,
            datum.dateRange.start.month,
            datum.dateRange.start.day
          );
          datum.endDate = this.dateString(datum.dateRange.end.year, datum.dateRange.end.month, datum.dateRange.end.day);

          datum.groupByValues.forEach((obj: any) => {
            const key = Object.keys(obj)[0];
            datum[key] = obj[key];
          });

          delete datum.dateRange;
          delete datum.groupByValues;
          delete datum.revenueAttributionMetricErrors;

          return datum;
        });
        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async accounts(token: Token): Promise<LinkedInRARSubAccount[]> {
    const accounts = await this.provider.requestSync('/rest/adAccounts', token, 'accounts', {}, {});
    return accounts;
  }

  buildAttributionWindows() {
    const attributionLookbackWindow: Dictionary<string> = {
      LAST_30_DAYS: '30 Day ',
      LAST_60_DAYS: '60 Days',
      LAST_90_DAYS: '90 Days',
      LAST_180_DAYS: '180 Days',
    };
    const windows: Dictionary<string> = {'': 'Default - 30 Day', ...attributionLookbackWindow};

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
    const accounts = await this.accounts(account.token);
    const windows = this.buildAttributionWindows();
    const engagement = this.buildAttributionWindows();

    // update database with ad accounts with list of campaigns ids
    await accountsService.update(this.provider.id(account), {accounts});
    return [
      {
        type: 'SELECT_SINGLE',
        name: 'engagementType',
        displayName: 'Engagement For Attribution Windows',
        helpText: 'Select the Engagement for report',
        options: Object.entries(engagement).map(([value, label]) => ({label: label, value})),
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
}
