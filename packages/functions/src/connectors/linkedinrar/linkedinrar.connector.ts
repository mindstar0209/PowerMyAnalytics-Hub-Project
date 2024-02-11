import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {LinkedInAccount} from '../linkedin/linkedin.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInRARAccount, LinkedInRAROAuthProvider} from './linkedinrar.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

type LinkedinRARType = 'businessManagerAccount' | 'campaign';

export interface LinkedInRARReportDataConfig extends ReportDataConfig {
  type: LinkedinRARType;
  attributionLookbackWindow?: string;
  page?: string | number;
}

function formatDates(dateRange: DateRange) {
  const startDate = {
    day: dateRange.start.getDate(),
    month: dateRange.start.getMonth() + 1,
    year: dateRange.start.getFullYear(),
  };

  const endDate = {
    day: dateRange.end.getDate(),
    month: dateRange.end.getMonth() + 1,
    year: dateRange.end.getFullYear(),
  };

  return `(start:(day:${startDate.day},month:${startDate.month.toString()},year:${startDate.year}),end:(day:${
    endDate.day
  },month:${endDate.month.toString()},year:${endDate.year}))`;
}

function builtParams(date: any, type: string, attributionLookbackWindow: any, engagementType: string) {
  const dimensions =
    type === 'businessManagerAccount' ? 'List(BUSINESS_MANAGER_ACCOUNT)' : 'List(CAMPAIGN_GROUP,CAMPAIGN)';
  const timeGranularity = type === 'businessManagerAccount' ? 'DAILY' : 'ALL';
  return {
    q: 'loggedInBusinessManagerAccount',
    dateRange: date,
    dimensions,
    timeGranularity,
    influenceLevel: 'ANY',
    attributionLookbackWindow,
    engagementType,
    // account: TODO need to add this option when is available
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

  async reportData(
    account: LinkedInAccount,
    dateRange: DateRange,
    config: LinkedInRARReportDataConfig
  ): Promise<DataResponse> {
    let otherParams, req;
    const date = formatDates(dateRange);
    const path = '/rest/revenueAttributionMetrics';
    config.attributionLookbackWindow = config.attributionLookbackWindow || 'LAST_30_DAYS(CLICK)';

    const startIndex = config.attributionLookbackWindow.indexOf('(') + 1;
    const endIndex = config.attributionLookbackWindow.indexOf(')');
    const engagementType = config.attributionLookbackWindow.substring(startIndex, endIndex);
    const attributionLookbackWindow = config.attributionLookbackWindow.substring(0, startIndex - 1);
    switch (config.type) {
      case 'businessManagerAccount':
        otherParams = builtParams(date, config.type, attributionLookbackWindow, engagementType);
        req = await this.provider.request(path, account.token, config.type, {
          ...otherParams,
        });

        return new DataResponse(req.data.elements);
      case 'campaign':
        otherParams = builtParams(date, config.type, attributionLookbackWindow, engagementType);
        req = await this.provider.request(path, account.token, config.type, {
          ...otherParams,
        });
        return new DataResponse(req.data.elements);
      default:
        throw new Error('Must supply type');
    }
  }

  buildAttributionWindows() {
    const attributionLookbackWindow: Dictionary<string> = {
      LAST_30_DAYS: '30 Day',
      LAST_60_DAYS: '60 Days',
      LAST_90_DAYS: '90 Days',
      LAST_180_DAYS: '180 Days',
    };
    const engagementType: Dictionary<string> = {
      IMPRESSION: 'per Impression',
      CLICK: 'per Click',
    };

    const windows: Dictionary<string> = {'': 'Default - ', ...attributionLookbackWindow, ...engagementType};

    return windows;
  }
  // async accountConfig(account: LinkedInRARAccount): Promise<ConfigItem[]> {
  //     const accounts = await this.accounts(account.token);
  //     const windows = this.buildAttributionWindows();
  //
  //     // update database with ad accounts with list of campaigns ids
  //     await accountsService.update(this.provider.id(account), {accounts});
  //     return [
  //         {
  //             type: 'SELECT_SINGLE',
  //             name: this.configMainKey,
  //             displayName: 'Accounts',
  //             helpText: 'Select the account you want to report on',
  //             options: accounts.map(a => ({label: this.accountName(a), value: a.id})),
  //         },
  //         {
  //             type: 'SELECT_SINGLE',
  //             name: 'attribution_windows',
  //             displayName: 'Action Attribution Windows',
  //             helpText: 'Select the attribution to report on',
  //             integrations: {
  //                 ga: false,
  //             },
  //             options: Object.entries(windows).map(([value, label]) => ({label: label, value})),
  //         },
  //     ];
  // }
}
