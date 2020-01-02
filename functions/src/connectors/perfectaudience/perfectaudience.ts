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
