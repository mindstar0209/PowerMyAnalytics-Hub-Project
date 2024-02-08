import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {LinkedInAccount} from '../linkedin/linkedin.oauth';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {LinkedInRARAccount, LinkedInRAROAuthProvider} from './linkedinrar.oauth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

type LinkedinRARType = 'revenueAttribution';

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
    switch (config.type) {
      case 'revenueAttribution':
        const date = formatDates(dateRange);

        config.attributionLookbackWindow = config.attributionLookbackWindow || 'LAST_30_DAYS(CLICK)';

        const startIndex = config.attributionLookbackWindow.indexOf('(') + 1;
        const endIndex = config.attributionLookbackWindow.indexOf(')');
        const engagementType = config.attributionLookbackWindow.substring(startIndex, endIndex);
        const attributionLookbackWindow = config.attributionLookbackWindow.substring(0, startIndex - 1);

        const req = await this.provider.request('/rest/revenueAttributionMetrics', account.token, config.type, {
          q: 'loggedInBusinessManagerAccount',
          dateRange: date,
          dimensions: 'List(BUSINESS_MANAGER_ACCOUNT)',
          timeGranularity: 'ALL',
          influenceLevel: 'ANY',
          attributionLookbackWindow,
          engagementType,
        });
        return new DataResponse(req.data.elements);
      default:
        throw new Error('Must supply type');
    }
  }

  buildAttributionWindows() {
    const window: Dictionary<string> = {
      'LAST_30_DAYS(CLICK)': '30 Day Click',
      'LAST_60_DAYS(CLICK)': '60 Days Click',
      'LAST_90_DAYS(CLICK)': '90 Days Click',
      'LAST_180_DAYS(CLICK)': '180 Days Click',
      'LAST_30_DAYS(IMPRESSION)': '30 Day Impression',
      'LAST_60_DAYS(IMPRESSION)': '60 Days Impression',
      'LAST_90_DAYS(IMPRESSION)': '90 Days Impression',
      'LAST_180_DAYS(IMPRESSION)': '180 Days Impression',
    };

    return window;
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
