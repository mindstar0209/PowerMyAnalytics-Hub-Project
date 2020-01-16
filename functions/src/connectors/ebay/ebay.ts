import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {subsetFields} from '../helpers/subset-fields';
import {queryString} from '../helpers/query-string';
import {base64encode} from '../helpers/base64/base64';

const convert = require('xml-js');

export class Ebay extends OAuthConnector {

  async request(path: string, access_token: string, type = null, other_params: any = {}) {

    const url = type === 'pagination' ? path : this.apiURL + path + '?' + queryString(other_params);

    console.info('requesting eBay', url, access_token, type, other_params);

    const res = await fetch(url, {
      headers: {
        'authorization': 'Bearer ' + access_token,
        'accept': 'application/json',
        'content-type': 'application/json'
      }
    });

    const json = await res.json();

    console.info('ebay data lastUpdatedDate', json.lastUpdatedDate);

    // pagination - maximum 1000 orders per request
    if ('next' in json) {
      console.log('in pagination');
      const next = await this.request(json.next, access_token, 'pagination');
      json.orders = json.orders.concat(next.orders);
    }

    // throw array of error messages
    if ('errors' in json) {
      console.error(json.errors);
      switch (type) {
        case 'traffic_day':
        case 'traffic_listing':
          if (json.errors[0].message === 'Too many requests') {
            return [];
          }
      }
      throw new Error(json.errors.map(e => e.message).join(', '));
    }

    return json;
  }

  async xmlRequest(access_token: string, type) {
    const url = 'https://api.ebay.com/ws/api.dll';
    const call = {
      profile: 'GetUser',
      items: 'GetMyeBaySelling'
    };
    const body = {
      profile: '<?xml version="1.0" encoding="utf-8"?> <GetUserRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> </GetUserRequest>',
      items: '<?xml version="1.0" encoding="utf-8"?> <GetMyeBaySellingRequest xmlns="urn:ebay:apis:eBLBaseComponents"> <ErrorLanguage>en_US</ErrorLanguage> <WarningLevel>High</WarningLevel> <ActiveList> </ActiveList> </GetMyeBaySellingRequest>'
    };
    let json;

    console.info('Requesting ebay XML', url, call[type], body[type]);

    const res = await fetch(url, {
      headers: {
        'X-EBAY-API-IAF-TOKEN': access_token,
        'X-EBAY-API-SITEID': 0,
        'X-EBAY-API-COMPATIBILITY-LEVEL': 967,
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

  async profile(token) {
    return await this.xmlRequest(token.access_token, 'profile');
  }

  id(profile: ProfileObj) {
    return profile.id;
  }

  // assert '.text' from object
  xmlobj2json(obj) {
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

  // convert date: YYYYMMDD to YYYY-MM-DD
  trafficToDate(date) {
    return date.substr(0, 4) + '-' + date.substr(4, 2) + '-' + date.substr(6, 2);
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: {
                   type: 'orders' | 'profiles' | 'traffic_day' | 'traffic_listing' | 'items',
                   fields?: string[]
                 }) {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);

    const accessToken = token.token.access_token;

    let marketplace;

    // prevent user to run ConnectorReport because of calls limit
    if (('fields' in config) && (config.type === 'traffic_day' || config.type === 'traffic_listing')) {
      return [];
    }

    const today = new Date();
    const dayTime = 1000 * 60 * 60 * 24;
    const latest = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/Los_Angeles'})); // 'today' in eBay timezone

    let report, res, earliest, beforLastUpdatedDate, trafficStart, trafficEnd, metricsKeys;

    switch (config.type) {
      case 'orders':
        // orders can fetch only 90 days back from today
        earliest = new Date(today.getTime() - 89 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        // because of error: 'Neither the start date nor the end date can be in the future'
        if (dateRange.end > latest) {
          dateRange.end = latest;
        }

        if (dateRange.start > dateRange.end) {
          return [];
        }
        const start = new Date(dateRange.start).toISOString();
        const end = new Date(dateRange.end).toISOString();

        // request orders
        res = await this.request('sell/fulfillment/v1/order', accessToken, config.type, {
          limit: 1000,
          filter: `creationdate:[${start}..${end}]`
        });

        report = [];
        res.orders.map(order => {
          order.cancelStatus = order.cancelStatus.cancelState;
          delete order.pricingSummary;
          delete order.paymentSummary;
          delete order.fulfillmentHrefs;
          delete order.fulfillmentStartInstructions;

          order.lineItems.forEach((item) => {
            const tax = order.ebayCollectAndRemitTax && item.ebayCollectAndRemitTaxes ? item.ebayCollectAndRemitTaxes.map(t => Number(t.amount.value)).reduce((a, b) => a + b, 0) : 0;
            report.push({
              date: order.creationDate.substr(0, 10),
              line_item_id: item.lineItemId,
              legacy_item_id: item.legacyItemId,
              item_name: item.title,
              sku: item.sku,
              quantity: item.quantity,
              lineItemCost: item.lineItemCost,
              total: item.total,
              deliveryCost: item.deliveryCost,
              tax,
              ...order
            });
          });
        });
        report.forEach(item => delete item.lineItems);

        return report;
      case 'profiles':
        res = await this.request('sell/analytics/v1/seller_standards_profile', accessToken, config.type);
        report = res.standardsProfiles.filter(standardsProfile => standardsProfile.metrics);
        report = report.map(sp => {
          sp.metrics.forEach(({metricKey, value}) => {
            sp[metricKey] = value === 'null' ? null : value;
            // change metric 'value' from string to number
            if (typeof value === 'object' && 'value' in value) {
              sp[metricKey].value = Number(sp[metricKey].value);
            }
          });
          delete sp.metrics;
          return sp;
        });

        return report.map(d => ({
          date: today.toISOString().substr(0, 10),
          ...d
        }));
      case 'traffic_day':
        // to avoid internal Error - dateRange.start must be before lastUpdatedDate - tasker request +30 days
        beforLastUpdatedDate = new Date(today.getTime() - 30 * dayTime);
        if (dateRange.start > beforLastUpdatedDate) {
          dateRange.start = beforLastUpdatedDate;
        }

        // can fetch 2 years back (365 * 2) in chunks of 90, controlled by dateSensitivity
        earliest = new Date(today.getTime() - 365 * 2 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }

        // because of error: 'Neither the start date nor the end date can be in the future', and beforLastUpdatedDate is never today...
        if (dateRange.end > latest) {
          dateRange.end = latest;
        }

        if (dateRange.start > dateRange.end) {
          return []
        }
        // traffic report today is in YYYYMMDD string
        trafficStart = dateRange.start.toISOString().substr(0, 10).split('-').join('');
        trafficEnd = dateRange.end.toISOString().substr(0, 10).split('-').join('');

        // move that code out when we will know all the marketplaces Site names (in traffic listing too).
        if (ebayMarketplacesMap[profile.Site]) {
          marketplace = ebayMarketplacesMap[profile.Site];
        } else throw new Error('Investigate new marketplace ' + profile.Site);

        res = await this.request('sell/analytics/v1/traffic_report', accessToken, config.type, {
          filter: `marketplace_ids:{${marketplace}},date_range:[${trafficStart}..${trafficEnd}]`,
          dimension: 'day',
          metric: subsetFields(trafficMetrics, config.fields, ['CLICK_THROUGH_RATE', 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE']).join(',')
        }).then(mtr => ({...mtr, marketplace}));

        metricsKeys = res.header.metrics;
        return res.records.map(row => {
          row.marketplace_id = marketplace;

          const d_date = row.dimensionValues[0].value;
          row.date = this.trafficToDate(d_date);
          delete row.dimensionValues;

          // duplicate code because weird CLICK_THROUGH_RATE miscalculate
          for (let i = 0; i < row.metricValues.length; i++) {
            row[metricsKeys[i].key] = row.metricValues[i].value === 'null' ? null : row.metricValues[i].value;
          }
          delete row.metricValues;

          row.CLICK_THROUGH_RATE /= 100;
          row.CLICKS = row.CLICK_THROUGH_RATE ? Math.round(row.LISTING_IMPRESSION_SEARCH_RESULTS_PAGE * row.CLICK_THROUGH_RATE) : 0;

          return row;
        });

      // TODO In issue #262 we ask ebay to support daily or enlage the limit
      // version that report date range in commits versions
      case 'traffic_listing':
        // to avoid NULL data - dateRange.end must be before lastUpdatedDate - so tasker request the day that 30 days before today
        beforLastUpdatedDate = new Date(today.getTime() - 30 * dayTime);
        if (dateRange.end > beforLastUpdatedDate) {
          dateRange.start = beforLastUpdatedDate;
          dateRange.end = beforLastUpdatedDate;
        }

        // can fetch 2 years back (365 * 2)
        earliest = new Date(today.getTime() - 365 * 2 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.start > dateRange.end) {
          return []
        }
        // traffic report day is in YYYYMMDD string
        trafficEnd = dateRange.end.toISOString().substr(0, 10).split('-').join('');

        // report listing by day (only end date) - request listing report per day
        if (ebayMarketplacesMap[profile.Site]) {
          marketplace = ebayMarketplacesMap[profile.Site];
        } else throw new Error('Investigate new marketplace ' + profile.Site);

        report = await this.request('sell/analytics/v1/traffic_report', accessToken, config.type, {
          filter: `marketplace_ids:{${marketplace}},date_range:[${trafficEnd}..${trafficEnd}]`,
          dimension: 'listing',
          metric: subsetFields(trafficMetrics, config.fields).join(',')
        })
          .then(mtr => ({...mtr, marketplace, day: dateRange.end}));

        if (report.records.length === 0) return [];

        metricsKeys = report.header.metrics;
        const listingNames = report.dimensionMetadata[0].metadataRecords;

        return report.records.map(row => {
          row.marketplace_id = report.marketplace;

          row.listing_id = row.dimensionValues[0].value;
          delete row.dimensionValues;
          row.listing_name = (listingNames.find(name => name.value.value === row.listing_id)).metadataValues[0].value;

          row.date = report.day;

          // duplicate code because weird CLICK_THROUGH_RATE miscalculate
          for (let i = 0; i < row.metricValues.length; i++) {
            row[metricsKeys[i].key] = row.metricValues[i].value === 'null' ? null : row.metricValues[i].value;
          }
          delete row.metricValues;

          row.CLICK_THROUGH_RATE /= 100;
          row.CLICKS = row.CLICK_THROUGH_RATE ? row.LISTING_IMPRESSION_SEARCH_RESULTS_PAGE * row.CLICK_THROUGH_RATE : 0;

          return row;
        });

      case 'items':
        // GetMyeBaySelling, maybe will need pagination
        res = await this.xmlRequest(accessToken, config.type);

        if (!res) {
          return [];
        }

        // remove all appearances of .text in data array (array of json objects)
        res.forEach(d => this.xmlobj2json(d));

        return res.map(item => ({
          date: today.toISOString().substr(0, 10),
          ...item
        }));
      default:
        throw new Error('Must supply type');
    }
  }
}
