import fetch from 'node-fetch';
import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
//import * as httpErrors from 'http-errors';
import {EbayAccount} from '../ebay.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as convert from 'xml-js';
import {EbayOrdersReportConfig} from '../connectors/ebay/reports/orders.report';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';

export class EbayAPIClient {
  apiUrl = 'https://api.ebay.com/';
  xmlApiUrl = 'https://api.ebay.com/ws/api.dll';
  PDTTimezone = 'America/Los_Angeles'; // issue #2361 - all dates must be converted to PDT timezone.
  today = new Date();

  constructor(private account: EbayAccount) {}

  // TODO edit request methods, they are usually ugly. they should return an instance of DataResponse

  async request(url: string, type: string) {
    const res = await fetch(url, {
      headers: {
        authorization: 'Bearer ' + this.account.token.access_token,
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
      if (type === 'traffic_day' || 'traffic_listing') {
        if (json.errors[0].message === 'Too many requests') {
          return new DataResponse([]);
        }
      }
      throw new Error(json.errors.map((e: {message: any}) => e.message).join(', '));
    }
    return new DataResponse(json, extras);
  }

  async profileReport(dateRange: DateRange, config: EbayOrdersReportConfig) {
    const path = `${this.apiUrl}sell/analytics/v1/seller_standards_profile?`;
    const req = await this.request(path, config.type);
    const res = req.data;

    let data = res.standardsProfiles.filter((standardsProfile: any) => standardsProfile.metrics);

    data = data.map((sp: any) => {
      sp.metrics.forEach(({metricKey, value}: any) => {
        sp[metricKey] = value === 'null' ? null : value;
        // change metric 'value' from string to number
        if (typeof value === 'object' && 'value' in value) {
          sp[metricKey].value = Number(sp[metricKey].value);
        }
      });
      delete sp.metrics;
      return sp;
    });

    const report = data.map((d: any) => ({
      date: toShortISO(this.today),
      ...d,
    }));

    return new DataResponse(report);
  }

  async ordersReport(dateRange: DateRange, config: EbayOrdersReportConfig) {
    // orders can fetch only 90 days back from today

    // because of error: 'Neither the start date nor the end date can be in the future'
    const start = new Date(dateRange.start).toISOString();
    const end = new Date(dateRange.end).toISOString();
    const params: any = {
      limit: 200,
      filter: `creationdate:[${start}..${end}]`,
    };
    let url = `${this.apiUrl}sell/fulfillment/v1/order?${new URLSearchParams(params)}`;
    if (config.page) {
      url = config.page;
    }
    console.info('requesting eBay', url, this.account.token.access_token, config.type, params);
    // request orders
    const req = await this.request(url, config.type);

    const res = req.data;

    const report: any[] = [];
    res.orders.map((order: any) => {
      order.cancelStatus = order.cancelStatus.cancelState;
      delete order.pricingSummary;
      delete order.paymentSummary;
      delete order.fulfillmentHrefs;

      const shipTo = order.fulfillmentStartInstructions.find((f: any) => f.fulfillmentInstructionsType === 'SHIP_TO');
      order.buyer = shipTo ? shipTo.shippingStep.shipTo : null;
      delete order.fulfillmentStartInstructions;

      order.lineItems.forEach((item: any) => {
        const tax =
          order.ebayCollectAndRemitTax && item.ebayCollectAndRemitTaxes
            ? item.ebayCollectAndRemitTaxes
                .map((t: any) => Number(t.amount.value))
                .reduce((a: number, b: number) => a + b, 0)
            : 0;
        report.push({
          date: order.creationDate.substring(0, 10),
          line_item_id: item.lineItemId,
          legacy_item_id: item.legacyItemId,
          item_name: item.title,
          sku: item.sku,
          quantity: item.quantity,
          lineItemCost: item.lineItemCost,
          total: item.total,
          deliveryCost: item.deliveryCost,
          tax,
          ...order,
        });
      });
    });
    report.forEach(item => delete item.lineItems);

    return new DataResponse(report, req.extras, this.PDTTimezone);
  }

  async itemsReport(dateRange: DateRange, config: EbayOrdersReportConfig) {
    const req = await this.xmlRequest('items', config.page as number);
    const res = req.data;

    if (!res.GetMyeBaySellingResponse.ActiveList) {
      return new DataResponse([]);
    }

    let data = res.GetMyeBaySellingResponse.ActiveList.ItemArray.Item;
    data = Array.isArray(data) ? data : [data]; // if single item it not an array

    // remove all appearances of .text in data array (array of json objects)
    data.forEach((d: any) => this.xmlobj2json(d));
    const report = data.map((item: any) => {
      item.date = toShortISO(this.today);

      if (item.Variations) {
        item.isVariations = true; // flag for filtering in template
      }
      delete item.Variations;
      delete item.SellerProfiles;

      return item;
    });
    return new DataResponse(report);
  }

  async itemsVarriationReport(dateRange: DateRange, config: EbayOrdersReportConfig) {
    const req = await this.xmlRequest('items', config.page as number);
    const res = req.data;

    if (!res.GetMyeBaySellingResponse.ActiveList) {
      return new DataResponse([]);
    }

    let data = res.GetMyeBaySellingResponse.ActiveList.ItemArray.Item;
    data = Array.isArray(data) ? data : [data]; // if single item it not an array

    // remove all appearances of .text in data array (array of json objects)
    data.forEach((d: any) => this.xmlobj2json(d));
    const report = data
      .filter((item: any) => item.Variations)
      .map((item: any) => {
        let variations = item.Variations.Variation;
        variations = Array.isArray(variations) ? variations : [variations]; // if single variation

        return variations.map((variation: any) => {
          variation.date = toShortISO(this.today);
          variation.ItemID = item.ItemID;

          variation.QuantityAvailable = variation.Quantity - variation.SellingStatus.QuantitySold;

          variation.SellingStatus_CurrentPrice = variation.StartPrice;
          variation.variation =
            variation.VariationSpecifics.NameValueList.Name + ': ' + variation.VariationSpecifics.NameValueList.Value;
          delete variation.VariationSpecifics;
          delete variation.VariationTitle;

          return variation;
        });
      })
      .reduce((a: any[], b: any[]) => a.concat(b), []);
    return new DataResponse(report);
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
        'X-EBAY-API-IAF-TOKEN': this.account.token.access_token,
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
    // remove all appearances of .text in json object
    this.xmlobj2json(json);
    return json;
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
    const res = await this.xmlRequest('profile');
    return res;
  }
}
