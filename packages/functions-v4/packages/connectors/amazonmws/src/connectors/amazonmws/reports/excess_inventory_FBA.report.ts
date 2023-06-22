import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AmazonMwsAccount} from '../../../amazonmws.account';
import {AmazonMwsAuth} from '../../../auth/amazonmws.auth';

export type AmazonMwsExcessInventoryFBAReportConfig = ReportDataConfig;

export class AmazonMwsExcessInventoryFBAReport extends LifetimeConnectorReport<
  AmazonMwsAccount,
  AmazonMwsExcessInventoryFBAReportConfig
> {
  type = 'excess_inventory_FBA';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  snapshotDateColumn = 'date'; // TODO remove if default
  dateColumns = ['date']; // TODO remove if default
  groupKeys = ['account_id', 'sku', 'marketplace_id'];

  maxReportDays = Infinity;

  joins = {inventory_FBA: {isUnique: true, keys: ['sku', 'marketplace_id']}};

  async report(account: AmazonMwsAccount, dateRange: DateRange, config: AmazonMwsExcessInventoryFBAReportConfig) {
    // const client = AmazonMwsAuth.getClient(account);

    // TODO
    /*
            const today = new Date();
        // no live report live requests because of the Throttling issue
        if (config.fields) {
            return new DataResponse([]);
        }
        let req, res, report;
        // sync data section
        switch (config.type) {
            case 'fees':
                const earliest = new Date(today.getTime() - 179 * date_1.dayTime); // fees can fetch only 180 days back from today
                const latest = today; // case of end date in the future (because of dateRangeExclusive issue)
                if (dateRange.start < earliest) {
                    dateRange.start = earliest;
                }
                if (dateRange.end > latest) {
                    dateRange.end = latest;
                }
                if (dateRange.start > dateRange.end) {
                    return new DataResponse([]);
                }
                dateRange.start.setTime(dateRange.start.getTime() - dateRange.start.getTimezoneOffset() * 60 * 1000);
                dateRange.end.setTime(dateRange.end.getTime() - dateRange.end.getTimezoneOffset() * 60 * 1000);
                const otherParams = config.page
                    ? { query: { NextToken: config.page } }
                    : {
                        query: {
                            PostedAfter: (0, date_1.toShortISO)(dateRange.start),
                            PostedBefore: (0, date_1.toShortISO)(dateRange.end),
                        },
                    };
                req = await this.provider.requestSync(account, 'finances', 'search', Object.assign({ operation: 'finances.listFinancialEvents' }, otherParams));
                res = req.data;
                if (!res) {
                    return new DataResponse([]);
                }
                report = this.buildDataFees(res);
                return new DataResponse(report, req.extras);
        }
        if (!(config.type in amazonmws_config_1.amazonMWSReportTypeName)) {
            throw new Error('Report type: ' + config.type + ' is unknown');
        }
        if (amazonMWSListingsTypes.indexOf(config.type) > -1) {
            // if Listings report - only 1 marketplace per report. supported by queries.
            if (config.marketplace_id) {
                req = await this.provider.request(account, 'reports', 'submit', {
                    operation: 'reports.createReport',
                    body: {
                        reportType: amazonmws_config_1.amazonMWSReportTypeName[config.type],
                        marketplaceIds: [config.marketplace_id],
                    },
                });
            }
            else {
                throw new Error('Listings report must have marketplace_id');
            }
        }
        else {
            if (config.type === 'inventory_events_FBA') {
                return new DataResponse([]); // TODO report is deprecated #3800
            }
            req = await this.provider.request(account, 'reports', 'submit', {
                operation: 'reports.createReport',
                body: {
                    reportType: amazonmws_config_1.amazonMWSReportTypeName[config.type],
                    dataStartTime: dateRange.start,
                    dataEndTime: dateRange.end,
                    marketplaceIds: account.marketplaces,
                },
            });
        }
        res = req.data;
        return new AsyncDataResponse(res.reportId);
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: AmazonMwsAccount) {
    // TODO
    /*
            const marketplaces = account.marketplaces || [];
        const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)
        const configs = [{ [this.mainKey]: account.id }];
        const tasks = {};
        amazonMWSTypes.forEach(t => (tasks[t] = configs));
        const isSupported = (m, t) => {
            const s = amazonmws_config_1.amazonMWSMarketplaces[m] ? amazonmws_config_1.amazonMWSMarketplaces[m].unSupportedReports : null;
            return !s || !s.has(t);
        };
        amazonMWSListingsTypes.forEach(t => (tasks[t] = marketplaces
            .filter(m => isSupported(m, t))
            .map(c => ({
            [this.mainKey]: account.id,
            marketplace_id: c,
        })))); // single marketplace per request
        // filter out FBA reports for non-FBA sellers
        if (!isFBA) {
            Object.keys(tasks).forEach(key => {
                if (key.indexOf('FBA') > -1) {
                    delete tasks[key];
                }
            });
        }
        return tasks;
    */
    return [];
  }
}
