import * as oauth2 from 'simple-oauth2';
import {ProviderAccountDocument} from '../base/account.document';
import {ConnectorGrantOAuthProvider} from '../base/base.oauth.grant';
import {ebayAuthenticationConfig, EbayAuthenticationConfig} from './ebay.config';
import {GRANT_TYPE} from '../../../../shared/interfaces/oauth';
import {base64encode} from '../../../../shared/utils/base64/base64';
import fetch from 'node-fetch';
import * as convert from 'xml-js';
import {DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface EbayAccount extends ProviderAccountDocument {
  site: string;
}

export class EbayOAuthProvider extends ConnectorGrantOAuthProvider<EbayAccount, EbayAuthenticationConfig> {
  title = 'eBay Seller Center';
  color = {base: '#b62020', contrast: 'white', iconColors: ['#E53238', '#0064D2', '#F5AF02', '#86B817']};

  constructor() {
    super('ebay', ebayAuthenticationConfig);
  }

  async getAccessToken(code: any, grantType: GRANT_TYPE = 'authorization_code'): Promise<oauth2.AccessToken> {
    const url = this.config.tokenHost + this.config.tokenPath;

    const authorization = base64encode(this.config.clientId + ':' + this.config.clientSecret);

    const headers = {
      authorization: 'Basic ' + authorization,
      'content-type': 'application/x-www-form-urlencoded',
    };

    // body encoding
    const details: any = {
      grant_type: grantType,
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
      method: 'POST',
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

  async request(path: string, token: oauth2.Token, type: string, otherParams: any = {}): Promise<DataResponse> {
    const url = this.config.apiUrl + path + '?' + new URLSearchParams(otherParams);

    console.info('requesting eBay', url, token, type, otherParams);

    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + token.access_token,
        accept: 'application/json',
        'content-type': 'application/json',
      },
    });

    const json = await res.json();

    console.info('ebay data lastUpdatedDate', json.lastUpdatedDate);

    // pagination - maximum 1000 orders per request
    const extras = [];
    const nextOffset = json.offset + json.limit;
    if (type === 'orders' && json.total > nextOffset) {
      console.log('in pagination', nextOffset);
      extras.push(new PaginationComplexResponse(nextOffset));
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
          obj[k] = obj[k].text;
        } else {
          this.xmlobj2json(obj[k]);
        }
      }
    });
  }

  async xmlRequest(token: oauth2.Token, type: string, page = 1) {
    const call: Dictionary<string> = {
      profile: 'GetUser',
      items: 'GetMyeBaySelling',
    };
    const body: Dictionary<string> = {
      profile:
        '<?xml version="1.0" encoding="utf-8"?> <GetUserRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> </GetUserRequest>',
      items: `<?xml version="1.0" encoding="utf-8"?> <GetMyeBaySellingRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> <ActiveList> <Pagination> <PageNumber>${page}</PageNumber> </Pagination> </ActiveList> </GetMyeBaySellingRequest>`,
    };

    console.info('Requesting ebay XML', call[type], body[type]);

    const res = await fetch(this.config.xmlApiUrl, {
      headers: {
        'X-EBAY-API-IAF-TOKEN': token.access_token,
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '967',
        'X-EBAY-API-CALL-NAME': call[type],
        'Content-Type': 'application/xml',
      },
      body: body[type],
      method: 'POST',
    });

    const text = await res.text();

    const json = JSON.parse(
      convert.xml2json(text, {
        compact: true,
        nativeType: true,
        ignoreAttributes: true,
        textKey: 'text',
        spaces: 4,
      })
    );

    if (type === 'items') {
      // pagination
      const extras = [];
      const totalPages = json.GetMyeBaySellingResponse.ActiveList
        ? json.GetMyeBaySellingResponse.ActiveList.PaginationResult.TotalNumberOfPages.text
        : 0;
      if (page < totalPages && page < 125) {
        // limit of 125 pages (200 per page) or 25,000 items (all). pages after 125 are not returned.
        extras.push(new PaginationComplexResponse(page + 1));
      }

      return new DataResponse(json, extras);
    }
    return json;
  }

  async account(token: oauth2.Token) {
    const accountReq = await this.xmlRequest(token, 'profile');

    // remove all appearances of .text in json object
    this.xmlobj2json(accountReq);

    const account = accountReq.GetUserResponse.User;

    return {
      id: account.UserID,
      name: account.Email,
      email: account.Email,
      photoURL: null,
      site: account.Site,
    };
  }
}
