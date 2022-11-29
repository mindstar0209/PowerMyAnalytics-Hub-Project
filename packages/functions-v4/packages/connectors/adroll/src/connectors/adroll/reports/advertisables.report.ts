import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {AdRollAccount} from '../../../adroll.account';
import {AdRollAuth} from '../../../auth/adroll.auth';

export type AdRollAdvertisablesReportConfig = ReportDataConfig;

export class AdRollAdvertisablesReport extends ConnectorReport<AdRollAccount, AdRollAdvertisablesReportConfig> {
  type = 'advertisables';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default

  async report(account: AdRollAccount, dateRange: DateRange, config: AdRollAdvertisablesReportConfig) {
    const client = AdRollAuth.getClient(account);

    // TODO
    /*
            const start = (0, date_1.toShortISO)(dateRange.start);
        const end = (0, date_1.toShortISO)(dateRange.end);
        // find user advertisable currency
        const advertisables = account.advertisables || [];
        const advertisable = advertisables.find((a) => a.eid === config.eid);
        const currency = advertisable ? advertisable.currency : 'USD';
        let req, res, report, query;
        switch (config.type) {
            case 'campaigns':
                query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adroll_config_1.adrollFields.advertisables.join(' ')}
              campaigns {
                ${adroll_config_1.adrollFields.campaigns.join(' ')}
                metrics(start: "${start}", end: "${end}", currency:${currency}) {
                  byDate {
                    ${(0, subset_fields_1.subsetFields)(adroll_config_1.adrollMetrics, config.fields, adroll_config_1.adrollRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
        }`;
                req = await this.provider.requestReport(account.token, query);
                res = req.data;
                report = res.advertisable.byEID.campaigns.map((campaign) => {
                    return campaign.metrics.byDate.map((datum) => {
                        return Object.assign({ eid: config.eid, campaign_eid: campaign.eid, campaign_name: campaign.name }, datum);
                    });
                }).reduce((a, b) => a.concat(b), []);
                return new data_response_1.DataResponse(report);
            case 'ads':
                query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adroll_config_1.adrollFields.advertisables.join(' ')}
              campaigns {
                ${adroll_config_1.adrollFields.campaigns.join(' ')}
                adgroups {
                  ${adroll_config_1.adrollFields.adgroups.join(' ')}
                  ads {
                    ${adroll_config_1.adrollFields.ads.join(' ')}
                    metrics(start: "${start}", end: "${end}", currency:${currency}) {
                      byDate {
                      ${(0, subset_fields_1.subsetFields)(adroll_config_1.adrollMetrics, config.fields, adroll_config_1.adrollRequiredFields).join(' ')}
                      }
                    }
                  }
                }
              }
            }
          }
        }`;
                req = await this.provider.requestReport(account.token, query);
                res = req.data;
                report = res.advertisable.byEID.campaigns.map((campaign) => {
                    return campaign.adgroups.map((adgroup) => {
                        return adgroup.ads.map((ad) => {
                            const destination_url = ad.destinationURL;
                            const utm = {};
                            // destination_url not always contains utm data.
                            if (destination_url.indexOf('utm') > -1) {
                                const params = new url.URLSearchParams(url.parse(destination_url).query || undefined);
                                utm.source = params.get('utm_source');
                                utm.medium = params.get('utm_medium');
                                utm.campaign = params.get('utm_campaign');
                                utm.content = params.get('utm_content');
                                utm.term = params.get('utm_term');
                            }
                            return ad.metrics.byDate.map((datum) => {
                                return Object.assign({ eid: config.eid, campaign_eid: campaign.eid, campaign_name: campaign.name, adgroup_eid: adgroup.eid, adgroup_name: adgroup.name, ad_eid: ad.eid, ad_name: ad.name, destination_url,
                                    utm }, datum);
                            });
                        }).reduce((a, b) => a.concat(b), []);
                    }).reduce((a, b) => a.concat(b), []);
                }).reduce((a, b) => a.concat(b), []);
                return new data_response_1.DataResponse(report);
            case 'advertisables':
                query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adroll_config_1.adrollFields.advertisables.join(' ')}
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDate {
                  ${(0, subset_fields_1.subsetFields)(adroll_config_1.adrollMetrics, config.fields, adroll_config_1.adrollRequiredFields).join(' ')}
                }
              }
            }
          }
        }`;
                req = await this.provider.requestReport(account.token, query);
                res = req.data;
                report = res.advertisable.byEID.metrics.byDate.map((datum) => {
                    return Object.assign({ eid: res.advertisable.byEID.eid, name: res.advertisable.byEID.name }, datum);
                });
                return new data_response_1.DataResponse(report);
            case 'domain':
                query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDomain {
                ${adroll_config_1.adrollFields.domain.join(' ')}
                  summary {
                    ${(0, subset_fields_1.subsetFields)(adroll_config_1.adrollDomainMetrics, config.fields, adroll_config_1.adrollDomainRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
        }`;
                req = await this.provider.requestReport(account.token, query);
                res = req.data;
                report = res.advertisable.byEID.metrics.byDomain.map((datum) => {
                    return Object.assign({ eid: config.eid, domain: datum.domain }, datum.summary);
                });
                return new data_response_1.DataResponse(report);
            default:
                throw new Error('Must supply type');
        }
    */
    return new DataResponse([], []).tz(account.timezone);
  }

  queries(account: AdRollAccount) {
    // TODO
    /*
            const advertisables = account.advertisables || [];
        const configs = advertisables.map(a => ({ eid: a.eid }));
        const tasks = {};
        this.reportTypes.forEach(t => tasks[t] = configs);
        return tasks;
    */
    return [];
  }
}
