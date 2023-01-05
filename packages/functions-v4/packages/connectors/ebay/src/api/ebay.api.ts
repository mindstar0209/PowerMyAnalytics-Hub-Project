import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {EbayAccount} from '../ebay.account';
import * as convert from 'xml-js';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {CodedError} from '@pma-functions/shared/src/errors';

export class EbayAPIClient {
  apiUrl = 'https://api.ebay.com/';
  xmlApiUrl = 'https://api.ebay.com/ws/api.dll';
  today = new Date();

  constructor(private account: EbayAccount) {}

  async request(path: string, params = {}) {
    console.info('requesting eBay', path, this.account.token.access_token, params);
    const url = `${this.apiUrl}${path}?${new URLSearchParams(params)}`;

    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + this.account.token.access_token,
        accept: 'application/json',
        'content-type': 'application/json',
      },
    });
    if (!res.ok) {
      console.log(await res.text());
      throw new CodedError(res.status, res.statusText);
    }
    const json = await res.json();
    console.info('ebay data lastUpdatedDate', json.lastUpdatedDate);

    // pagination - maximum 1000 orders per request
    const extras = [];
    const nextOffset = json.offset + json.limit;
    if (json.offset && json.total > nextOffset) {
      console.log('in pagination', nextOffset);
      extras.push(new PaginationComplexResponse(nextOffset));
    }

    // throw array of error messages
    if ('errors' in json) {
      console.error(json.errors);
      //TODO move to traffic Report try and catch

      // if (type === 'traffic_day' || 'traffic_listing') {
      //   if (json.errors[0].message === 'Too many requests') {
      //
      //     return new DataResponse([]);
      //   }
      // }

      throw new Error(json.errors.map((e: {message: any}) => e.message).join(', '));
    }
    return new DataResponse(json, extras);
  }

  async profileReport() {
    const path = 'sell/analytics/v1/seller_standards_profile';
    const req = await this.request(path);

    return new DataResponse(req.data.standardsProfiles);
  }

  async ordersReport(dateRange: DateRange, page: number): Promise<DataResponse> {
    // orders can fetch only 90 days back from today
    // because of error: 'Neither the start date nor the end date can be in the future'
    const start = new Date(dateRange.start).toISOString();
    const end = new Date(dateRange.end).toISOString();
    const params: any = {
      limit: 200, // Maximum: 200 Default: 50
      offset: page || 0,
      filter: `creationdate:[${start}..${end}]`,
    };
    const path = 'sell/fulfillment/v1/order';
    const req = await this.request(path, params);
    return new DataResponse(req.data.orders, req.extras);
  }

  async items(dateRange: DateRange, page: number) {
    const call = 'GetMyeBaySelling'; // https://developer.ebay.com/devzone/xml/docs/reference/ebay/getmyebayselling.html
    const body = `<?xml version="1.0" encoding="utf-8"?> <GetMyeBaySellingRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> <ActiveList> <Pagination> <PageNumber>${page}</PageNumber> </Pagination> </ActiveList> </GetMyeBaySellingRequest>`;
    const req = await this.xmlRequest(call, body, page);
    const res = req.data;

    if (!res.GetMyeBaySellingResponse.ActiveList) {
      return new DataResponse([]);
    }

    let data = res.GetMyeBaySellingResponse.ActiveList.ItemArray.Item;
    data = Array.isArray(data) ? data : [data]; // if single item it not an array

    // remove all appearances of .text in data array (array of json objects)
    data.forEach((d: any) => this.xmlobj2json(d));
    return new DataResponse(data, req.extras);
  }

  private async xmlRequest(call: string, body: string, page = 1) {
    console.info('Requesting ebay XML', call, body);
    const res = await fetch(this.xmlApiUrl, {
      headers: {
        'X-EBAY-API-IAF-TOKEN': this.account.token.access_token,
        'X-EBAY-API-SITEID': '0',
        'X-EBAY-API-COMPATIBILITY-LEVEL': '967',
        'X-EBAY-API-CALL-NAME': call,
        'Content-Type': 'application/xml',
      },
      body: body,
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

    const extras: any[] = [];
    if (call === 'GetMyeBaySelling') {
      // pagination
      const totalPages = json.GetMyeBaySellingResponse.ActiveList
        ? json.GetMyeBaySellingResponse.ActiveList.PaginationResult.TotalNumberOfPages.text
        : 0;
      if (page < totalPages && page < 125) {
        // limit of 125 pages (200 per page) or 25,000 items (all). pages after 125 are not returned.
        extras.push(new PaginationComplexResponse(page + 1));
      }

      return new DataResponse(json, extras);
    }
    // remove all appearances of .text in json object
    this.xmlobj2json(json);

    return new DataResponse(json, extras);
  }

  private xmlobj2json(obj: any) {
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
    const call = 'GetUser'; // https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetUser.html
    const body =
      '<?xml version="1.0" encoding="utf-8"?> <GetUserRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> </GetUserRequest>';

    return await this.xmlRequest(call, body);
  }
}
