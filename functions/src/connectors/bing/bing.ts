import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import * as soap from 'soap';
import {RemoteUnZipper} from '../helpers/remote-zip';
import {CSV2JSON} from '../helpers/csv-parser';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {ConfigItem} from '../helpers/group-configs';
import {subsetFields} from '../helpers/subset-fields';
import {AsyncDataResponse} from '../helpers/async';
import * as url from 'url';
import {AuthorizationError, BadRequestError} from '../helpers/errors';


export class Bing extends OAuthConnector {

  async requestCompetitionReport(token: string, accountId: number, start: Date, end: Date, fields?: string[]) {
    console.info('Insights Request (competition)', token, accountId, start, end);

    const client = await soap.createClientAsync(this.conf.api.adInsight);
    client.addSoapHeader({
      'tns:AuthenticationToken': token,
      'tns:DeveloperToken': this.conf.dev_token,
      'tns:CustomerAccountId': accountId
    });

    const SearchParameter: any = [{
      attributes: {'xsi:type': 'DateRangeSearchParameter'},
      EndDate: {Day: end.getDate(), Month: end.getMonth() + 1, Year: end.getFullYear()},
      StartDate: {Day: start.getDate(), Month: start.getMonth() + 1, Year: start.getFullYear()},
    }];
    if (fields && fields.indexOf(this.dateColumn) > -1) {
      SearchParameter.push({
        attributes: {'xsi:type': 'AuctionSegmentSearchParameter'},
        Segment: 'Day',
      });
    }

    const insightsRequest = {
      EntityType: 'Account',
      SearchParameters: {
        SearchParameter
      }
    };

    return await client.GetAuctionInsightDataAsync(insightsRequest);
  }

  buildDataCompetition(res) {
    let report;

    if (res.Segments) { // build daily
      const dateColumnName = this.dateColumn;
      report = res.Entries.AuctionInsightEntry.map(domain => {
        return domain.SegmentedKpis.AuctionInsightKpi.map(datum => {
          datum.domain = domain.DisplayDomain;

          const date = datum.Segments.string[0].split('/');
          datum[dateColumnName] = `${date[2]}-${date[0].length === 1 ? `0${date[0]}` : date[0]}-${date[1].length === 1 ? `0${date[1]}` : date[1]}`;
          delete datum.Segments;

          return datum;
        })
      }).reduce((a, b) => a.concat(b), []);
    } else { // build total
      report = res.Entries.AuctionInsightEntry.map(domain => ({
        domain: domain.DisplayDomain,
        ...domain.AggregatedKpi
      }));
    }

    return report.map(datum => { // unique field name for AveragePosition
      datum.competitionAveragePosition = datum.AveragePosition;
      delete datum.AveragePosition;
      return datum;
    })
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: { type: string, account: number, fields?: string[] }): Promise<any> {
    console.info('liveData', userKey, accountId, dateRange, config);

    const start = new Date(dateRange.start);
    const end = new Date(dateRange.end);

    if (!(config.type in reportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    const accessToken = token.token.access_token;

    // Special Sync Report
    if (config.type === 'competition') {
      try {
        const res = await this.requestCompetitionReport(accessToken, config.account, start, end, config.fields);
        if (!res[0].Result.Entries) {
          return [];
        }
        return this.buildDataCompetition(res[0].Result);
      } catch (e) {
        console.error(JSON.stringify(e));
        if (JSON.stringify(e).indexOf('Authentication failed. Either supplied credentials are invalid or the account is inactive') > -1) {
          throw new AuthorizationError('Authentication failed. Either supplied credentials are invalid or the account is inactive')
        }
        throw new Error('Could not create insights report');
      }
    }

    // Regular Reports
    try {
      let reportId;
      do { // For some reason need to retry a few times
        const reportDetails = await this.requestReport(accessToken, config.account, start, end, reportTypeName[config.type], config.fields);
        reportId = reportDetails[0].ReportRequestId;
      } while (!reportId);

      return new AsyncDataResponse(reportId);
    } catch (e) {
      console.error(e);
      console.error(JSON.stringify(e));
      if (e.code && e.code > 0) {
        throw e;
      }
      if (e.cause) {
        console.error('cause', e.cause.root.Envelope.Body.detail || e.cause.root.Envelope.Body.Fault.detail);
        if (JSON.stringify(e.cause).indexOf('InvalidCredentials') > -1) {
          throw new AuthorizationError('Invalid Credentials')
        }
      }
      throw new Error('Could not create report');
    }
  }

  queries(profile: ProfileObj) {
    const accounts = profile.accounts || [];
    const accountQueries = accounts.map(account => ({account: Number(account.Id)}));

    return {
      search: accountQueries,
      keywords: accountQueries,
      adgroups: accountQueries,
      ads: accountQueries,
      goals: accountQueries,
      products: accountQueries,
      adextension: accountQueries,
      dsa: accountQueries,
      campaigns: accountQueries,
      competition: accountQueries,
    };
  }
}
