import {ProfileObj} from '../../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../../services/zohoSubscriptionManager';
import fetch from 'node-fetch';
import {ConfigItem} from '../../helpers/group-configs';
import {LinkedIn} from './linkedIn';
import {cachedMethod} from '../../helpers/cached-method';
import {queryString} from '../../helpers/query-string';
import {chunkArray} from '../../helpers/chunk-array/chunk-array';
import {AuthorizationError} from '../../helpers/errors';

export class LinkedInCompanies extends LinkedIn {

  async request(path: string, access_token: string, type = null, other_params: any = {}, use_string_params = false) {
    const url = use_string_params ? this.apiURL + path : this.apiURL + path + '?' + queryString(other_params);
    const headers = type === 'ugc' || type === 'ugc_paging' ? {
      'authorization': 'Bearer ' + access_token,
      'x-restli-protocol-version': '2.0.0'
    } : {'authorization': 'Bearer ' + access_token};

    console.info('requesting LinkedIn Companies', url, access_token, type, other_params, headers);

    const res = await fetch(url, {headers});
    const json = await res.json();

    if (!res.ok) {
      console.error(res.headers);
      console.error(json);
      if (json.status === 401) {
        throw new AuthorizationError(json.message);
      }
      throw new Error(json.status + ' - ' + json.message);
    }

    // pagination
    let link, next;

    switch (type) {
      case 'daily_follower':
      case 'daily_page':
      case 'daily_share':
        link = json.paging.links.find(l => l.rel === 'next');
        if (link) { // weird share pagination
          console.log(json);
          throw new Error('in daily weird pagination');
        }
        break;
      case 'ugc':
      case 'ugc_paging':
        link = json.paging.links.find(l => l.rel === 'next');
        if (link) { // weird share pagination
          console.info('in pagination');
          const newPath = link.href.split('?')[1];
          next = await this.request('/v2/ugcPosts' + '?' + newPath, access_token, 'ugc_paging', {}, true);
          json.elements = json.elements.concat(next.elements);
        }
        break;
      case 'share_socialActions':
      case 'ugc_videoAnalytics':
        break;
      default:
        if ('paging' in json) {
          if (json.elements.length === json.paging.count) { // regular pagination
            console.info('in pagination');
            other_params.count = json.paging.count;
            other_params.start = json.paging.start + json.paging.count;
            next = await this.request(path, access_token, type, other_params);
            json.elements = json.elements.concat(next.elements);
          }
        }
    }

    return json;
  }
}
