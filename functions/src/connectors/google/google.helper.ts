import fetch from 'node-fetch';
import {Token} from 'simple-oauth2';
import {CodedError} from '../../utils/errors/errors';

export class GoogleAPIClient {
  constructor(private apiUrl: string) {
  }

  async request(path: string, token: Token, body = null, method = 'GET'): Promise<any> {
    const url = path.startsWith('http') ? path : this.apiUrl + path;

    console.info('Requesting Google', url, token.access_token, JSON.stringify(body), method);

    let res;
    switch (method) {
      case 'GET':
        res = await fetch(url, {headers: {'authorization': 'Bearer ' + token.access_token}});
        break;
      case 'POST':
        res = await fetch(url, {
          headers: {
            'authorization': 'Bearer ' + token.access_token,
            'content-type': 'application/json'
          },
          body: JSON.stringify(body),
          method
        });
        break;
      default:
        throw new Error('Must supply type');
    }

    if (res.status === 204) { // Success, no content
      return null;
    }

    const json = await res.json();

    // pagination - accounts.locations.list OR accounts.locations.reviews.list
    // TODO make complex pagination
    if ('nextPageToken' in json) {
      console.log('in pagination');
      const contentType = Object.keys(json)[0];
      const next = await this.request(path.split('?')[0] + '?' + 'pageToken=' + json.nextPageToken, token);
      json[contentType] = json[contentType].concat(next[contentType]);
    }

    if ('error' in json) {
      console.log('Errored in', url);
      throw new CodedError(json.error.code, json.error.message);
    }

    return json;
  }
}
