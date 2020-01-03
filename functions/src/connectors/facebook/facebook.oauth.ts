import {Token} from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {facebookAuthenticationConfig, FacebookAuthenticationConfig} from './facebook.config';
import fetch from 'node-fetch';
import {AuthorizationError, NoAccountError} from '../../utils/errors/errors';
import {canSplitDateRange, equallySplitDateRange} from '../../utils/split-date-range/split-date-range';
import {FacebookPage} from './facebook_pages.connector';
import {FacebookAdAccount} from './facebook_ads.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface FacebookAccount extends ProviderAccountDocument {
  pages?: FacebookPage[];
  accounts?: FacebookAdAccount[];
}


export class FacebookOAuthProvider extends ConnectorGrantOAuthProvider<FacebookAccount, FacebookAuthenticationConfig> {
  title = 'Facebook';
  color = {base: '#3b5998', contrast: 'white'};

  constructor() {
    super('facebook', facebookAuthenticationConfig);
  }

  async asyncRequest(path: string, token: Token, fields: string[] = [], other_params: any = {}): Promise<string> {
    const url = this.buildURL(path, fields, other_params);
    const accessToken = token.access_token;

    console.info('Requesting Facebook Async', url, accessToken);

    const res = await fetch(url, {
      method: 'POST',
      headers: {'authorization': 'Bearer ' + accessToken}
    });
    const json = await res.json();
    console.info('Async response', json);

    if (!res.ok) {
      if (!json.error) {
        throw new Error('Unknown error, check log for response');
      } else {
        if (json.error.code === 415 || // OAuthException: Two factor authentication required
          json.error.code === 190) { // Error validating access token: The session has been invalidated because the user changed their password or Facebook has changed the session for security reasons.
          throw new AuthorizationError(json.error.message);
        }
        throw new Error(json.error.message);
      }
    }

    return json.report_run_id;
  }

  async asyncReportStatus(account: FacebookAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const status = await this.request(reportInfo, account.token);
    if (status.async_status === 'Job Completed') {
      return true;
    }
    if (status.async_status === 'Job Failed') {
      // TODO rethink this error
      throw new Error('Timeout'); // Split the task, to reduce chance of failure.
    }

    return false;
  }

  async asyncReportData(account: FacebookAccount, dateRange: DateRange, config: any, reportInfo: any, reportStatus: any) {
    const res = await this.request(reportInfo + '/insights', account.token, [], {limit: 1000});
    return res.data;
  }

  buildURL(path: string, fields: string[] = [], otherParams: any = {}, after = null) {
    let url = this.config.apiUrl + path + '?';
    if (fields.length > 0) {
      url += 'fields=' + fields.join(',');
    }
    // Update other get parameters
    Object.keys(otherParams)
      .forEach(k => url = url += '&' + k + '=' +
        (typeof otherParams[k] === 'object' ? JSON.stringify(otherParams[k]) : otherParams[k]));

    if (after) {
      url += '&after=' + after;
    }

    return url;
  }

  async request(path: string, token: Token, fields: string[] = [], otherParams: any = {}, exclusive = false, after = null, afterDate?: string): Promise<any> {
    // after_date is only used because Instagram media doesn't support since & after.
    if (afterDate && !otherParams.since) {
      throw new Error('When specifying after date column, make sure to include a since date');
    }

    const url = this.buildURL(path, fields, otherParams, after);
    const accessToken = token.access_token;

    console.info('Requesting Facebook', url, accessToken);
    const res = await fetch(url, {headers: {'authorization': 'Bearer ' + accessToken}});
    const json = await res.json();
    if (!res.ok) {
      if (!json.error) {
        console.error(json);
        throw new Error('Unknown error, check log for response');
      }

      if (json.error.code === 190 || // Error validating access token: some more specific error here
        json.error.code === 200 || // OAuthException: Requires ads_management permission to manage the object
        json.error.code === 294 || // Managing advertisements requires an access token with the extended permission for ads_management
        json.error.code === 10) { // OAuthException: can happen when you switch your Instagram Business Account to an Instagram Creator Account.
        throw new AuthorizationError(json.error.message);
      }

      if (json.error.code === 1 || // Please reduce the amount of data you're asking for, then retry your request
        (json.error.code === 100 && json.error.error_subcode === 1504016) ||  // Time range too long
        (json.error.code === 100 && json.error.message === '(#100) There cannot be more than 30 days (2592000 s) between since and until.')) {

        const newDates = (since: string, until: string) => otherParams.time_range ? {
          time_range: {
            since,
            until
          }
        } : {since, until};

        const rSince = otherParams.time_range ? otherParams.time_range.since : otherParams.since;
        const rUntil = otherParams.time_range ? otherParams.time_range.until : otherParams.until;

        // get report type
        if (rSince && rUntil && !after && canSplitDateRange({start: rSince, end: rUntil, exclusive})) {
          const dateRanges = equallySplitDateRange({start: rSince, end: rUntil, exclusive});

          console.info('Data limit reached. Splitting request by date', dateRanges);

          const reports: any[] = await Promise.all(dateRanges.map(({start, end}) =>
            this.request(path, token, fields, {
              ...otherParams,
              ...newDates(start.toISOString().substr(0, 10), end.toISOString().substr(0, 10))
            }, exclusive, after, afterDate)));

          return {data: reports.map(r => r.data).reduce((a, b) => a.concat(b), [])};
        } else {
          const newLimit = Math.floor(otherParams.limit / 2);
          if (newLimit !== 0) {
            console.info('Data limit reached. Reducing request limit to', newLimit);
            return this.request(path, token, fields, {
              ...otherParams,
              limit: newLimit
            }, exclusive, after, afterDate);
          }
        }
      } else if (json.error.code === 100 && json.error.error_subcode === 2108006) {
        const newLimit = Math.floor(otherParams.limit / 2);
        if (newLimit !== 0) {
          console.log('Media Posted Before Business Account Conversion, reducing limit', newLimit);
          return this.request(path, token, fields, {
            ...otherParams,
            limit: newLimit
          }, exclusive, after, afterDate);
        } else {
          return {data: []};
        }
      } else if (json.error.code === 401) {
        throw new NoAccountError(this.type);
      }


      console.error(url); // Requests are parallel, need to know which one crashed
      console.error(json.error);
      throw new Error(json.error.error_user_msg ? json.error.error_user_msg : json.error.message);
    }

    if (!afterDate || (json.data.length > 0 && new Date(json.data[json.data.length - 1][afterDate]) > new Date(otherParams.since))) {
      if (json.paging && json.paging.next && json.paging.cursors) {
        console.info('Asking for next data');
        const next: any = await this.request(path, token, fields, otherParams, exclusive, json.paging.cursors.after, afterDate);
        return {data: json.data.concat(next.data)}
      }
    }

    return json;
  }

  urlParamsUTM(params: any[]) {
    const utm: Dictionary<string | null> = {};
    params.forEach(urlParams => {
      utm.source = urlParams.get('utm_source') || utm.source || null;
      utm.medium = urlParams.get('utm_medium') || utm.medium || null;
      utm.campaign = urlParams.get('utm_campaign') || utm.campaign || null;
      utm.content = urlParams.get('utm_content') || utm.content || null;
      utm.term = urlParams.get('utm_term') || utm.term || null;
    });
    return utm;
  }

  async account(token: Token) {
    const account = await this.request('me', token, ['id', 'name', 'email', 'picture']);

    console.log('Facebook account', account);

    return {
      id: account.id,
      name: account.name,
      email: account.email || null,
      photoURL: account.picture ? account.picture.data ? account.picture.data.url || null : null : null
    };
  }
}
