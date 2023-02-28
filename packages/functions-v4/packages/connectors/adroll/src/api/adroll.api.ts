import fetch, {Response} from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {AdRollAccount, AdRollSubAccount} from '../adroll.account';
import {GraphQLClient} from 'graphql-request';
import {
  adrollDomainMetrics,
  adrollDomainRequiredFields,
  adrollFields,
  adrollMetrics,
  adrollRequiredFields,
} from '../connectors/adroll/constants';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {DateRange} from '../../../../shared/src/cache-live-range/cache-live-range';
import {toShortISO} from '@pma/shared/utils/date/date';

export class AdRollAPIClient {
  apiUrl = 'https://services.adroll.com/api/v1/';
  graphQLUrl = 'https://services.adroll.com/reporting/api/v1/query';

  constructor(private account: AdRollAccount) {}

  private async handleRequestError(res: Response) {
    const text = await res.text();
    let json: any;
    try {
      json = JSON.parse(text);
    } catch (e) {
      console.error(e);
      console.error(text);
      throw new Error('Investigate unknown fetch error, not JSON');
    }
    console.error(json);

    const error = json.errors[0];
    const errorText = `${error.code}: ${error.message}`;
    if (error.message === 'Invalid user eid in external auth header') {
      throw new httpErrors.Unauthorized(errorText);
    }
    // apiproxy:8: The access token you provided isn't valid. Obtain a new access token.
    if (error.code === 'apiproxy:8') {
      throw new httpErrors.Unauthorized(errorText);
    }
    throw new Error(errorText);
  }

  private async request(path: string) {
    const reqUrl = this.apiUrl + path;
    console.info('Requesting AdRoll', reqUrl, this.account.token.access_token);
    const res = await fetch(reqUrl, {
      headers: {authorization: `Bearer ${this.account.token.access_token}`},
    });

    if (!res.ok) {
      await this.handleRequestError(res);
    }

    const json = await res.json();
    return new DataResponse(json.results);
  }

  private async requestReport(query: string) {
    console.info('Request AdRoll report', this.account.token.access_token, query);
    const graphQLClient = new GraphQLClient(this.graphQLUrl, {
      fetch, // fix for serve:functions failed with "XMLHttpRequest is not defined" -> https://github.com/prisma-labs/graphql-request/issues/399#issuecomment-1278272186
      headers: {authorization: `Bearer ${this.account.token.access_token}`},
    });

    let json: any;
    try {
      json = await graphQLClient.request(query);
    } catch (e) {
      console.error(e);
      let message;
      if (e.response.errors) {
        message = e.response.errors[0].message;
        if (
          message === 'Login credentials denied for user None (512)' ||
          message === 'Invalid user eid in external auth header (512)'
        ) {
          throw new httpErrors.Unauthorized(message);
        }
        throw new Error(message);
      }
      throw new Error(e.response.error);
    }
    return new DataResponse(json);
  }

  async getOrganization() {
    const res = await this.request('organization/get');
    return res.data;
  }

  async advertisables(): Promise<AdRollSubAccount[]> {
    const res = await this.request('organization/get_advertisables');
    return res.data.map((a: any) => ({name: a.name, eid: a.eid, currency: a.currency}));
  }

  // TODO regenerate test-assets/advertisablesReport.json
  async advertisablesReport(eid: string, dateRange: DateRange, currency: string, fields?: string[]) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const query = `{
          advertisable {
            byEID(advertisable: "${eid}") {
              ${adrollFields.advertisables.join(' ')}
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDate {
                  ${subsetFields(adrollMetrics, fields, adrollRequiredFields).join(' ')}
                }
              }
            }
          }
    }`;
    return this.requestReport(query);
  }

  // TODO regenerate test-assets/campaignsReport.json
  async campaignsReport(eid: string, dateRange: DateRange, currency: string, fields?: string[]) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const query = `{
          advertisable {
            byEID(advertisable: "${eid}") {
              ${adrollFields.advertisables.join(' ')}
              campaigns {
                ${adrollFields.campaigns.join(' ')}
                metrics(start: "${start}", end: "${end}", currency:${currency}) {
                  byDate {
                    ${subsetFields(adrollMetrics, fields, adrollRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
    }`;
    return this.requestReport(query);
  }

  async adsReport(eid: string, dateRange: DateRange, currency: string, fields?: string[]) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const query = `{
          advertisable {
            byEID(advertisable: "${eid}") {
              ${adrollFields.advertisables.join(' ')}
              campaigns {
                ${adrollFields.campaigns.join(' ')}
                adgroups {
                  ${adrollFields.adgroups.join(' ')}
                  ads {
                    ${adrollFields.ads.join(' ')}
                    metrics(start: "${start}", end: "${end}", currency:${currency}) {
                      byDate {
                      ${subsetFields(adrollMetrics, fields, adrollRequiredFields).join(' ')}
                      }
                    }
                  }
                }
              }
            }
          }
    }`;
    return this.requestReport(query);
  }

  // TODO regenerate test-assets/domainReport.json
  async domainReport(eid: string, dateRange: DateRange, currency: string, fields?: string[]) {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const query = `{
          advertisable {
            byEID(advertisable: "${eid}") {
              metrics(start: "${start}", end: "${end}", currency:${currency}) {
                byDomain {
                ${adrollFields.domain.join(' ')}
                  summary {
                    ${subsetFields(adrollDomainMetrics, fields, adrollDomainRequiredFields).join(' ')}
                  }
                }
              }
            }
          }
    }`;
    return this.requestReport(query);
  }
}
