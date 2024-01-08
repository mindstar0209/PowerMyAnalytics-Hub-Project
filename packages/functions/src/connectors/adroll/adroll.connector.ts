import {MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {Token} from 'simple-oauth2';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {AdRollAccount, AdRollOAuthProvider} from './adroll.oauth';
import * as url from 'url';
import {
  adrollDomainMetrics,
  adrollDomainRequiredFields,
  adrollFields,
  adrollMetrics,
  adrollRequiredFields,
} from './adroll.config';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {Request} from 'express';
import {accountsService} from '../../services';
import {AuthorizationError, BadRequestError} from '../../utils/errors/errors';

type AdRollType = 'advertisables' | 'campaigns' | 'ads' | 'domain';

export interface AdRollReportDataConfig extends ReportDataConfig {
  type: AdRollType;
  eid: string;
}

export interface AdRollSubAccount {
  eid: string;
  name: string;
  currency: string;
}

export class AdRollConnector extends MigratedDataConnector<AdRollAccount, AdRollOAuthProvider, AdRollReportDataConfig> {
  title = 'AdRoll';

  configMainKey = 'eid';

  isCurrencySupported = true;

  // try dateSensitive because of error 'something went wrong'
  dateRangeSensitive = {
    advertisables: 30,
    campaigns: 30,
    ads: 30,
  };

  dateRangeExclusive = new Set<AdRollType>(['advertisables', 'campaigns', 'ads', 'domain']);
  tablesPriority = ['advertisables', 'campaigns', 'ads', 'domain']; // for fast scorecards calculating
  dontFetch = new Set<AdRollType>(['domain']);

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content', 'adgroup_name'],
    // keyword: ['utm_term'], // No utm term in DB so far...
    adDestinationUrl: ['destination_url'],
    adCost: ['cost'],
    adClicks: ['clicks'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1y1lZcM1Dg6WNYj4GpNRY-InT3X6gyqx8vCTAWxbDxrvWp2tYh4TrzsNn',
    deploymentId: 'AKfycbytWKWQzdmjgGipCu5iIiVAmsww5sNqdbKDT8km2HjduAzDL8RbhR8',
    templateId: '651bb952-0fdc-4f0d-8ad7-8887beaff015',
  };

  reportTypes: AdRollType[] = ['advertisables', 'campaigns', 'ads', 'domain'];

  constructor() {
    super('adroll', new AdRollOAuthProvider());
    this.init();
  }

  async advertisables(token: Token): Promise<AdRollSubAccount[]> {
    // https://developers.adroll.com/docs/crud-api/reference.html#get--api-v1-organization-get_advertisables
    const req = await this.provider.request('organization/get_advertisables', token);
    const res = req.data;
    return res.map((a: any) => ({name: a.name, eid: a.eid, currency: a.currency}));
  }

  getConfigName(account: AdRollAccount, config: any) {
    const accounts = account.advertisables || [];
    const adAccount = accounts.find(a => a.eid === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async accountConfig(account: AdRollAccount): Promise<ConfigItem[]> {
    let advertisables: AdRollSubAccount[] = account.advertisables || [];
    try {
      advertisables = await this.advertisables(account.token);
      await accountsService.update(this.provider.id(account), {advertisables});
    } catch (e) {
      if (e instanceof AuthorizationError || !account.advertisables) {
        throw e;
      }
    }

    return [
      {
        type: 'SELECT_SINGLE',
        name: 'eid',
        displayName: 'Advertisables',
        helpText: 'Select the advertisable you want to report on',
        options: advertisables.map(a => ({label: this.adAccountName(a), value: a.eid})),
      },
    ];
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;
      console.log('relevantAccountIds', relevantAccountIds);

      const allAccounts: AdRollSubAccount[] = (req as any).accountSnapshot.get('advertisables') || [];
      const accounts = allAccounts.filter(({eid}: any) => relevantAccountIds.has(eid));
      if (accounts.length < relevantAccountIds.size) {
        throw new BadRequestError('Can not access one or more of these adroll accounts. Please reconnect. | ');
      }

      this.accountSchemaCurrency(
        schema,
        accounts.map(a => a.currency)
      );
    }

    return schema;
  }

  async reportData(
    account: AdRollAccount,
    dateRange: DateRange,
    config: AdRollReportDataConfig
  ): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    // find user advertisable currency
    const advertisables = account.advertisables || [];
    const advertisable = advertisables.find((a: any) => a.eid === config.eid);
    const currency = advertisable ? advertisable.currency : 'USD';

    let req, res: any, report, query;
    switch (config.type) {
      case 'campaigns':
        query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adrollFields.advertisables.join(' ')}
              campaigns {
                ${adrollFields.campaigns.join(' ')}
                metrics(start: "${start}", end: "${end}", currency:${currency}) {
                  byDate {
                    ${subsetFields(adrollMetrics, config.fields, adrollRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
        }`;
        req = await this.provider.requestReport(account.token, query);
        res = req.data;
        report = res.advertisable.byEID.campaigns
          .map((campaign: any) => {
            return campaign.metrics.byDate.map((datum: any) => {
              return {
                eid: config.eid,
                campaign_eid: campaign.eid,
                campaign_name: campaign.name,
                ...datum,
              };
            });
          })
          .reduce((a: any, b: any) => a.concat(b), []);

        return new DataResponse(report);
      case 'ads':
        query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adrollFields.advertisables.join(' ')}
              campaigns {
                ${adrollFields.campaigns.join(' ')}
                adgroups {
                  ${adrollFields.adgroups.join(' ')}
                  ads {
                    ${adrollFields.ads.join(' ')}
                    metrics(start: "${start}", end: "${end}", currency:${currency}) {
                      byDate {
                      ${subsetFields(adrollMetrics, config.fields, adrollRequiredFields).join(' ')}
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
        report = res.advertisable.byEID.campaigns
          .map((campaign: any) => {
            return campaign.adgroups
              .map((adgroup: any) => {
                return adgroup.ads
                  .map((ad: any) => {
                    const destination_url = ad.destinationURL;
                    const utm: any = {};
                    // destination_url not always contains utm data.
                    if (destination_url.indexOf('utm') > -1) {
                      const params = new url.URLSearchParams(url.parse(destination_url).query || undefined);
                      utm.source = params.get('utm_source');
                      utm.medium = params.get('utm_medium');
                      utm.campaign = params.get('utm_campaign');
                      utm.content = params.get('utm_content');
                      utm.term = params.get('utm_term');
                    }
                    return ad.metrics.byDate.map((datum: any) => {
                      return {
                        eid: config.eid,
                        campaign_eid: campaign.eid,
                        campaign_name: campaign.name,
                        adgroup_eid: adgroup.eid,
                        adgroup_name: adgroup.name,
                        ad_eid: ad.eid,
                        ad_name: ad.name,
                        destination_url,
                        utm,
                        ...datum,
                      };
                    });
                  })
                  .reduce((a: any, b: any) => a.concat(b), []);
              })
              .reduce((a: any, b: any) => a.concat(b), []);
          })
          .reduce((a: any, b: any) => a.concat(b), []);

        return new DataResponse(report);
      case 'advertisables':
        query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              ${adrollFields.advertisables.join(' ')}
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDate {
                  ${subsetFields(adrollMetrics, config.fields, adrollRequiredFields).join(' ')}
                }
              }
            }
          }
        }`;
        req = await this.provider.requestReport(account.token, query);
        res = req.data;
        report = res.advertisable.byEID.metrics.byDate.map((datum: any) => {
          return {
            eid: res.advertisable.byEID.eid,
            name: res.advertisable.byEID.name,
            ...datum,
          };
        });

        return new DataResponse(report);
      case 'domain':
        query = `{
          advertisable {
            byEID(advertisable: "${config.eid}") {
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDomain {
                ${adrollFields.domain.join(' ')}
                  summary {
                    ${subsetFields(adrollDomainMetrics, config.fields, adrollDomainRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
        }`;
        req = await this.provider.requestReport(account.token, query);
        res = req.data;
        report = res.advertisable.byEID.metrics.byDomain.map((datum: any) => {
          return {
            eid: config.eid,
            domain: datum.domain,
            ...datum.summary,
          };
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: AdRollAccount) {
    const advertisables = account.advertisables || [];

    const configs = advertisables.map(a => ({eid: a.eid}));

    const tasks: Dictionary<Omit<AdRollReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  private adAccountName(adAccount: AdRollSubAccount) {
    return adAccount.name + ' (' + adAccount.eid + ')';
  }
}
