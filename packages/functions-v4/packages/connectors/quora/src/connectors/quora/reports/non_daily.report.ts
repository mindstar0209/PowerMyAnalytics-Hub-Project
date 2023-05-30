import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {QuoraAccount} from '../../../quora.account';
import {QuoraAuth} from '../../../auth/quora.auth';

export type QuoraNonDailyReportConfig = ReportDataConfig;

export class QuoraNonDailyReport extends ConnectorReport<QuoraAccount, QuoraNonDailyReportConfig> {
  type = 'non_daily';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: QuoraAccount, dateRange: DateRange, config: QuoraNonDailyReportConfig) {
    // const client = QuoraAuth.getClient(account);

    // TODO
    /*
            const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        const otherParams = {
            startDate: start,
            endDate: end,
        };
        config.attribution_windows = config.attribution_windows || '';
        const attributionWindows = config.attribution_windows === '' ? 'CLICK_28_DAY,VIEW_1_DAY' : config.attribution_windows;
        let fields;
        let req, res, report;
        switch (config.type) {
            case 'daily':
                if (!config.fields || (config.fields && config.fields.includes('date'))) {
                    otherParams.granularity = 'DAY'; // if undefined it 'TOTAL'
                }
                fields = (0, subset_fields_1.subsetFields)(quora_config_1.quoraMetrics, config.fields, quora_config_1.quoraRequiredFields);
                req = await this.provider.request(`accounts/${config.account_id}`, account.token, 'campaigns', Object.assign(Object.assign({ level: 'ACCOUNT', fields: fields.join(','), attributionWindows, conversionTypes: quora_config_1.quoraConversionTypes.join(',') }, otherParams), { offset: config.page || 0 }));
                res = req.data.data;
                report = res.map((datum) => {
                    datum.date = datum.startDate || start; // use start when non-daily
                    delete datum.startDate;
                    delete datum.endDate;
                    this.fixCurrencyFields(datum, ['spend']); // only spend available in this report
                    return datum;
                });
                return new DataResponse(report, req.extras);
            case 'non_daily':
                fields = (0, subset_fields_1.subsetFields)(quora_config_1.quoraMetrics.concat(Object.values(quora_config_1.quoraFields).reduce((a, b) => a.concat(b), [])), config.fields, quora_config_1.quoraRequiredFields);
                req = await this.provider.request(`accounts/${config.account_id}`, account.token, 'campaigns', Object.assign(Object.assign({ level: this.reportLevel(fields), fields: fields.join(','), attributionWindows, conversionTypes: quora_config_1.quoraConversionTypes.join(',') }, otherParams), { offset: config.page || 0 }));
                res = req.data.data;
                report = res.map((datum) => {
                    datum.date = start;
                    this.fixCurrencyFields(datum, quora_config_1.quoraCurrencyFields);
                    const utm = {};
                    const landingURL = datum.landingURL;
                    // destination_url not always contains utm data. utm_source is required
                    if (landingURL && landingURL.indexOf('utm_source') > -1) {
                        const params = new url.URLSearchParams(url.parse(landingURL).query || undefined);
                        utm.source = params.get('utm_source');
                        utm.medium = params.get('utm_medium');
                        utm.campaign = params.get('utm_campaign');
                        utm.content = params.get('utm_content');
                        utm.term = params.get('utm_term');
                    }
                    return Object.assign(Object.assign({}, datum), { utm });
                });
                return new DataResponse(report, req.extras);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: QuoraAccount) {
    // TODO
    /*
            const adAccounts = account.accounts || [];
        const configs = adAccounts.map(a => ({ account_id: a.id, attribution_windows: '' }));
        const tasks = {};
        this.reportTypes.forEach(t => (tasks[t] = configs));
        return tasks;
    */
    return [];
  }
}
