import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {EbayAccount} from '../ebay.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as convert from 'xml-js';

export class EbayAPIClient {
  apiUrl = 'https://api.ebay.com/';
  xmlApiUrl = 'https://api.ebay.com/ws/api.dll';

  constructor(private account: EbayAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(path, type, otherParams = {}, isPaging) {
    const url = isPaging ? path : this.apiUrl + path + '?' + new URLSearchParams(otherParams);
    console.info('requesting eBay', url, this.account.token, type, otherParams);
    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + this.account.token,
        accept: 'application/json',
        'content-type': 'application/json',
      },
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
      throw new Error(json.errors.map(e => e.message).join(', '));
    }
    return new DataResponse(json, extras);
  }

  async xmlRequest(type: string, page = 1) {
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

    const res = await fetch(this.xmlApiUrl, {
      headers: {
        'X-EBAY-API-IAF-TOKEN': `${this.account.token}`,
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

  async me() {
    const res = await this.xmlRequest('profile');
    // remove all appearances of .text in json object
    this.xmlobj2json(res);
    return res.data;
  }
}
