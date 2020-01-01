import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {queryString} from '../helpers/query-string';
import {AuthorizationError} from '../helpers/errors';
import {OAUTH_TYPES} from '../helpers/authTypes';
import {encrypt, decrypt} from '../helpers/encryption/encryption';
import * as url from 'url';
import {ConfigItem} from '../helpers/group-configs';

export class PerfectAudience extends OAuthConnector {
  async getAccessToken(code, grant_type = 'authorization_code', req = null) {
    console.info('clientId', code.clientId);
    if (code.clientSecret) {  // is first login or refresh token
      console.info('clientSecret', code.clientSecret);
    } else {
      console.info('encryptedClientSecret', code.encryptedClientSecret);
      code.clientSecret = decrypt(code.encryptedClientSecret);
    }

    const reqUrl = this.conf.token_host + this.conf.token_path;

    const headers = {
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      email: code.clientId,
      password: code.clientSecret
    };

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    console.info('get token', reqUrl, headers, formBody);

    const res = await fetch(reqUrl, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST'
    });

    const json = await res.json();
    if ('error_code' in json) {
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    const token: any = {
      access_token: json.token
    };

    token.expires_in = 7200; // 2 hours
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);
    token.credentials = {
      clientId: code.clientId,
      encryptedClientSecret: code.encryptedClientSecret ? code.encryptedClientSecret : encrypt(code.clientSecret)
    };

    return {token: token};
  }

  async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
    const sites = await this.sites(token.token.access_token);
    await this.accountRef(userKey, accountId).child('sites').set(sites);
    return [{
      type: 'SELECT_SINGLE',
      name: 'site_id',
      displayName: 'Sites',
      helpText: 'Select the site you want to report on',
      options: sites.map(a => ({label: a.name + ' (' + a.url + ')', value: a.id}))
    }]
  }

  async request(path: string, access_token: string, other_params: any = {}) {

    const reqUrl = this.apiURL + path + '?' + queryString(other_params);

    console.info('requesting PerfectAudience', reqUrl, access_token, other_params);

    const res = await fetch(reqUrl, {
      headers: {
        'authorization': access_token
      }
    });

    const json = await res.json();

    if ('error_code' in json) {
      console.error(json);
      if (json.error_code === 'INVALID_CREDENTIALS') {
        throw new AuthorizationError(`Invalid Credentials. Please reconnect in ${this.redirect_uri}`);
      }
      throw new Error(json.error_code + ' - ' + json.error_message);
    }

    return json;
  }

  async sites(access_token: string): Promise<Array<any>> {
    const sites = (await this.request('sites', access_token, 'report')).sites;

    return sites.map(site => {
      return {
        id: site._id,
        name: site.name,
        url: site.url,
      };
    });
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: { type: 'campaigns' | 'ads' | 'ad_data', site_id: string, fields?: string[] }) {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token.access_token;

    const today = new Date();

    let res;
    switch (config.type) {
      case 'campaigns': // lifetime
        res = (await this.request('reports/campaign_report', accessToken, {
          interval: 'lifetime',
          site_id: config.site_id
        })).report;

        return res.map(datum => {
          datum.date = today;
          return datum;
        });

      case 'ads': // lifetime
        res = (await this.request('reports/ad_report', accessToken, {
          interval: 'lifetime',
          site_id: config.site_id
        })).report;

        return res.map(datum => {
          datum.date = today;
          return datum;
        });

      case 'ad_data':
        res = (await this.request('ads', accessToken, {
          site_id: config.site_id
        })).ads;

        return res.map(ad => {
          ad.ad_id = ad._id;
          delete ad._id;

          const utm: any = {};
          // destination_url not always contains utm data. utm_source is required
          if (ad.click_url.indexOf('utm_source') > -1) {
            const params = new url.URLSearchParams(url.parse(ad.click_url).query);
            utm.source = params.get('utm_source');
            utm.medium = params.get('utm_medium');
            utm.campaign = params.get('utm_campaign');
            utm.content = params.get('utm_content');
          }

          return {
            ...ad,
            utm
          };
        });
      default:
        throw new Error('Must supply type');
    }
  }
}
