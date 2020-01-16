import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {ebayAuthenticationConfig, EbayAuthenticationConfig} from './ebay.config';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {base64encode} from '../../utils/base64/base64';
import fetch from 'node-fetch';
import * as convert from 'xml-js';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export type EbayAccount = ProviderAccountDocument;

export class EbayOAuthProvider extends ConnectorGrantOAuthProvider<EbayAccount, EbayAuthenticationConfig> {
  title = 'eBay';
  color = {base: '#b62020', contrast: 'white'};

  constructor() {
    super('ebay', ebayAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code'): Promise<oauth2.AccessToken> {
    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(this.config.clientId + ':' + this.config.clientSecret);

    const headers = {
      'authorization': 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded'
    };

    // body encoding
    const details: any = {
      grant_type: grantType
    };

    switch (grantType) {
      case 'authorization_code':
        details.code = code;
        details.redirect_uri = this.config.redirectUri;
        break;
      case 'refresh_token':
        details.refresh_token = code;
        details.scope = this.config.authScope;
        break;
      default:
        throw new Error('Unknown grant type: ' + grantType);
    }

    const formBody = [];
    for (const property in details) {
      const encodedKey = encodeURIComponent(property);
      const encodedValue = encodeURIComponent(details[property]);
      formBody.push(encodedKey + '=' + encodedValue);
    }

    const res = await fetch(url, {
      headers,
      body: formBody.join('&').toString(),
      method: 'POST'
    });

    const token = await res.json();
    token.expires_at = new Date(Date.now() + token.expires_in * 1000);

    if (token.refresh_token_expires_in) {
      token.refresh_token_expires_at = new Date(Date.now() + token.refresh_token_expires_in * 1000);
    }

    if (!token.refresh_token && grantType === 'refresh_token') {
      token.refresh_token = code;
    }

    return this.simpleOAuth2Client.accessToken.create(token);
  }

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}, isPaging?: boolean): Promise<DataResponse> {
    const url = isPaging ? path : this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting eBay', url, token, type, otherParams);

    const res = await fetch(url, {
      headers: {
        'authorization': 'Bearer ' + token.access_token,
        'accept': 'application/json',
        'content-type': 'application/json'
      }
    });

    const json = await res.json();

    console.info('ebay data lastUpdatedDate', json.lastUpdatedDate);

    // pagination - maximum 1000 orders per request
    const extras = [];
    if ('next' in json && type === 'orders') {
      console.log('in pagination');
      extras.push(new PaginationComplexResponse(json.next));
    }

    // throw array of error messages
    if ('errors' in json) {
      console.error(json.errors);
      switch (type) {
        case 'traffic_day':
        case 'traffic_listing':
          if (json.errors[0].message === 'Too many requests') {
            return new DataResponse([]);
          }
      }
      throw new Error(json.errors.map((e: any) => e.message).join(', '));
    }

    return new DataResponse(json, extras);
  }

  // assert '.text' from object
  xmlobj2json(obj: any) {
    Object.keys(obj).forEach(k => {
      if (typeof obj[k] === 'object') {
        if ('text' in obj[k]) {
          obj[k] = obj[k].text
        } else {
          this.xmlobj2json(obj[k])
        }
      }
    });
  }

  async xmlRequest(token: oauth2.Token, type: string) {
    const call: Dictionary<string> = {
      profile: 'GetUser',
      items: 'GetMyeBaySelling'
    };
    const body: Dictionary<string> = {
      profile: '<?xml version="1.0" encoding="utf-8"?> <GetUserRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> </GetUserRequest>',
      items: '<?xml version="1.0" encoding="utf-8"?> <GetMyeBaySellingRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> <ActiveList> </ActiveList> </GetMyeBaySellingRequest>'
    };
    let json;

    console.info('Requesting ebay XML', call[type], body[type]);

    const res = await fetch(this.config.xmlApiUrl, {
      headers: {
        'X-EBAY-API-IAF-TOKEN': token.access_token,
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '967',
        'X-EBAY-API-CALL-NAME': call[type],
        'Content-Type': 'application/xml'
      },
      body: body[type],
      method: 'POST'
    });

    const text = await res.text();

    switch (type) {
      case 'profile':
        json = JSON.parse(convert.xml2json(text, {
          compact: true,
          nativeType: true,
          ignoreAttributes: true,
          textKey: 'text',
          spaces: 4
        }));

        // remove all appearances of .text in json object
        this.xmlobj2json(json);
        json = json.GetUserResponse.User;

        const id = json.UserID;
        delete json.UserID;
        const email = json.Email;
        delete json.Email;
        // returns profile
        return {id, email, name: email, ...json};
      case 'items':
        json = JSON.parse(convert.xml2json(text, {
          compact: true,
          nativeType: true,
          ignoreAttributes: true,
          textKey: 'text',
          spaces: 4
        }));

        // returns array of items
        if (json.GetMyeBaySellingResponse.ActiveList) {
          return json.GetMyeBaySellingResponse.ActiveList.ItemArray.Item;
        }
        return;
    }
  }

  async account(token: Token) {
    return await this.xmlRequest(token.access_token, 'profile');

    const account = await this.accountRequest(token.access_token);
    console.log('Bing account', account);

    return {
      id: account.Id,
      name: account.Name ? (account.Name.FirstName + ' ' + account.Name.LastName) : account.UserName,
      email: account.ContactInfo && account.ContactInfo.Email ? account.ContactInfo.Email : account.UserName,
      photoURL: null
    };
  }
}
