import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAccount} from '../../../facebook.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {FacebookAuth} from '../../../auth/facebook.auth';
import {DataResponse, DateSplitComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {dayTime, monthTime, toShortISO} from '@pma/shared/utils/date/date';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {
  availableActionBreakdowns,
  availableBreakdowns,
  FacebookAdsReportDataConfig,
  insightsFields,
  liveBreakdowns,
} from '../constants';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';
import {TryAgainSoonResetAuxiliaryError} from '@pma-functions/shared/src/errors';
import {equallySplitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';

export abstract class FacebookAdsBaseInsightsReport extends ConnectorReport<
  FacebookAccount,
  FacebookAdsReportDataConfig
> {
  abstract type: string;

  maxReportDays = Infinity;

  async report(account: FacebookAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAuth.getClient(account);

    let start = dateRange.start;
    const end = dateRange.end;

    // (#3018) The start date of the time range cannot be beyond 37 months from the current date
    const earliest = new Date(new Date().getTime() - 37 * monthTime);
    if (start < earliest) {
      start = earliest;
    }
    if (start > end) {
      return new DataResponse([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
    }

    if (config.fields && (config.fields.indexOf('custom') > -1 || config.fields.indexOf('results') > -1)) {
      config.fields.push('actions');
      config.fields.push('action_values');
      config.fields.push('unique_actions');
    }

    // Ask for attribution windows if not "none"
    // const windows = config.action_attribution_windows === 'none' ? [] :
    //   ['1d_click', '7d_click', '28d_click', '1d_view', '7d_view', '28d_view'];

    console.log('insightsFields', config.fields);

    const fields = subsetFields(insightsFields, config.fields);
    const fieldsLiveBreakdowns = subsetFields(liveBreakdowns, config.fields);
    const breakdowns = config.fields
      ? config.fields.filter(f => availableBreakdowns.has(f)).concat(fieldsLiveBreakdowns)
      : [];
    // Breakdown constraint.
    if (breakdowns.indexOf('platform_position') > -1 && breakdowns.indexOf('publisher_platform') === -1) {
      breakdowns.push('publisher_platform');
    }

    const actionBreakdowns = this.getActionBreakdowns(config);
    // Breakdown constraint.
    if (actionBreakdowns.length > 0 && actionBreakdowns.indexOf('action_type') === -1) {
      actionBreakdowns.push('action_type');
    }

    const level = this.insightsLevel(config.fields || fields);

    const reqParams: Dictionary = {
      // action_attribution_windows: windows, // removed because it affect the reporting #2737
      level,
      time_increment: this.timeIncrement(config.fields || fields),
      time_range: {
        since: toShortISO(start),
        until: toShortISO(end),
      },
      breakdowns: breakdowns.join(','),
      action_breakdowns: actionBreakdowns.join(','),
    };

    if (config.action_attribution_setting === 'account') {
      reqParams.use_account_attribution_setting = 'true';
    } else {
      reqParams.use_unified_attribution_setting = 'true'; // Get the data the way the user sees it in the UI
    }

    return await client.insights(config.account, fields, reqParams);
  }

  async asyncReportStatus(
    account: FacebookAccount,
    dateRange: DateRange,
    config: FacebookAdsReportDataConfig,
    reportInfo: string
  ): Promise<any> {
    const client = FacebookAuth.getClient(account);

    const status = await client.getReportStatus(reportInfo);

    const isTimeout = status.time_ref * 1000 < Date.now() - dayTime;
    console.log(status, isTimeout);

    if (status.async_status === 'Job Completed') {
      return true;
    }

    if (status.async_status === 'Job Failed' || isTimeout) {
      if (toShortISO(dateRange.start) !== toShortISO(dateRange.end)) {
        const dateRanges = equallySplitDateRange(dateRange);
        console.info('Data limit reached. Splitting request by date', dateRanges);
        return new DataResponse(
          [],
          dateRanges.map(({start, end}) => new DateSplitComplexResponse(start, end, true))
        );
      }

      throw new TryAgainSoonResetAuxiliaryError();
    }

    return false;
  }

  async asyncReportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: FacebookAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const client = FacebookAuth.getClient(account);

    const limit = (config.page ? config.page.limit || null : null) || 1000;
    const after = config.page ? config.page.after || undefined : undefined;

    const req = await client.downloadReport(account, dateRange, config, reportInfo, reportStatus, limit, after);

    const builtData = req.data
      .map((d: any) => this.buildData(d, 'action_type'))
      .reduce((a: [], b: []) => a.concat(b), [])
      .map((datum: any) => {
        const d = new Date(datum.date_start);
        return {
          date: d,
          month: toShortISO(d, 'month').replace('-', ''),
          ...datum,
        };
      });

    // Pad data with none existing dates
    builtData.push({date: toShortISO(dateRange.start)});
    builtData.push({date: toShortISO(dateRange.end)});

    return new DataResponse(builtData, req.extras);
  }

  getActionBreakdowns(config: FacebookAdsReportDataConfig): string[] {
    return config.fields ? config.fields.filter(f => availableActionBreakdowns.has(f)) : [];
  }

  timeIncrement(fields?: string[]): string {
    if (!fields || fields.indexOf(this.dateColumns[0]) > -1 || fields.indexOf('date_start') > -1) {
      return '1';
    }

    if (fields.indexOf('month') > -1) {
      return 'monthly';
    }

    return '';
  }

  abstract insightsLevel(fields: string[]): string;

  private buildData(datum: any, key: string): any[] {
    const results: Dictionary = {};

    Object.keys(datum).forEach(k => {
      const v = datum[k];
      if (Array.isArray(v)) {
        // Store the array as a serialized object
        const rawResults: Dictionary<Dictionary<number>> = {};
        v.forEach(o => {
          const name = o[key];
          // Create object
          const oCopy = {...o};
          delete oCopy[key];

          if (Object.keys(oCopy).length > 0) {
            Object.keys(oCopy).forEach(k => (oCopy[k] = Number(oCopy[k])));
            rawResults[name] = oCopy;
          }
        });
        datum[k + '_raw'] = JSON.stringify(rawResults);

        delete datum[k];
      }
    });

    if ('quality_ranking' in datum) {
      datum.quality_ranking = readableName(datum.quality_ranking);
    }

    const resVal = Object.values(results);
    return resVal.length === 0 ? datum : resVal.map(res => ({...datum, ...res}));
  }

  queries(account: FacebookAccount) {
    return (account.accounts || []).map(a => ({
      account: a.id,
      action_attribution_setting: null,
    }));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
