import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import * as MwsApi from 'amazon-mws';
import {AsyncDataResponse} from '../helpers/async';
import {fixKeysName} from '../helpers/fix-keys-name/fix-keys-name';
import {OAUTH_TYPES} from '../helpers/authTypes';
import {subsetFields} from '../helpers/subset-fields';
import {ConfigItem} from '../helpers/group-configs';
import {AuthorizationError, TryAgainSoonError} from '../helpers/errors';

export class AmazonMWS extends OAuthConnector {

  async getAccessToken(code, grant_type = 'authorization_code', req = null) {
    console.info('clientId', code.clientId);
    console.info('clientSecret', code.clientSecret);
    console.info('extra', code.extra);

    const json = await JSON.parse(code.extra);
    const token = {
      token: {
        seller_id: code.clientId,
        mws_auth_token: code.clientSecret,
        marketplace: json.marketplace, // default marketplace - require for knowing the url of the dummy request
        name: json.name
      }
    };

    await this.userMarketplaces(token.token); // dummy for checking keys

    return token;
  }

  async request(token: any, type, method, other_params: any = {}) {
    const pmaAccessKeyId = this.conf[amazonMarketplaces[token.marketplace].region].id;
    const pmaAccessKeySecret = this.conf[amazonMarketplaces[token.marketplace].region].secret;
    const host = amazonMarketplaces[token.marketplace].apiURL;

    const amazonMws = new MwsApi();
    amazonMws.setApiKey(pmaAccessKeyId, pmaAccessKeySecret);
    amazonMws.setHost(host); // set apiURL by marketplace

    console.info('requesting Amazon MWS', host, token, type, method, other_params);

    let res, next;
    try {
      res = await amazonMws[type][method]({
        SellerId: token.seller_id,
        MWSAuthToken: token.mws_auth_token,
        ...other_params
      });
    } catch (e) {
      console.error(e);
      if (e.Message.indexOf('exceeding limit of 17 per 5 minutes') > -1 || // creating report request limit
        type === 'reports' && method === 'submit' && e.Code === 'RequestThrottled') { // creating report failed because of throttling
        throw new TryAgainSoonError(e.Message);
      }
      if (e.Code === 'AccessDenied') {
        throw new AuthorizationError(e.Message)
      }
      throw new Error(e.Code + ' - ' + e.Message);
    }

    let nextToken;
    switch (type) {
      case 'finances': // fees request (only shipment events)
        nextToken = res.NextToken;
        const data = res.FinancialEvents.ShipmentEventList.ShipmentEvent;
        res = Array.isArray(data) ? data : [data]; // if one item it is an object, not array

        if (nextToken) { // fees pagination
          console.info('in pagination');
          next = await this.request(token, 'finances', 'search', {
            Version: other_params.Version,
            Action: 'ListFinancialEventsByNextToken',
            NextToken: nextToken
          });
          res = res.concat(next);
        }
        break;
      case 'sellers':
        nextToken = res.NextToken;
        res = res.ListMarketplaces.Marketplace;

        if (nextToken) { // fees pagination
          console.info('in pagination');
          next = await this.request(token, 'sellers', 'search', {
            Version: other_params.Version,
            Action: 'ListMarketplaceParticipationsByNextToken',
            NextToken: nextToken
          });
          res = res.concat(next);
        }
        break;
    }

    return res;
  }

  async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
    const marketplaces = await this.userMarketplaces(token.token);
    await this.accountRef(userKey, accountId).child('marketplaces').set(marketplaces);

    return super.configData(userKey, accountId, profile, token);
  }

  async userMarketplaces(token) {
    const marketplacesRes = await this.request(token, 'sellers', 'search', {
      Version: '2011-07-01',
      Action: 'ListMarketplaceParticipations'
    });

    return Array.isArray(marketplacesRes) ? subsetFields(marketplacesRes.map(m => m.MarketplaceId), Object.keys(amazonMarketplaces)) : [marketplacesRes.MarketplaceId];
  }

  buildDataFees(res) {
    const report = [];

    res.filter(Boolean).forEach(order => {
      // if one item in order it is an object. more - it is an array.
      const items = Array.isArray(order.ShipmentItemList.ShipmentItem) ? order.ShipmentItemList.ShipmentItem : [order.ShipmentItemList.ShipmentItem];

      items.forEach(item => {
        const data = {
          date: order.PostedDate,
          amazon_order_id: order.AmazonOrderId,
          OrderItemId: item.OrderItemId,
          sku: item.SellerSKU
        };

        // Charges
        if (item.ItemChargeList) {
          item.ItemChargeList.ChargeComponent.forEach(e => {
            if (e.ChargeAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemCharges',
                type: e.ChargeType,
                amount: e.ChargeAmount.CurrencyAmount,
                currency: e.ChargeAmount.CurrencyCode
              })
            }
          })
        }

        // Fees
        if (item.ItemFeeList) {
          const feeArray = Array.isArray(item.ItemFeeList.FeeComponent) ? item.ItemFeeList.FeeComponent : [item.ItemFeeList.FeeComponent];
          feeArray.forEach(e => {
            if (e.FeeAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemFees',
                type: e.FeeType,
                amount: e.FeeAmount.CurrencyAmount * (-1),
                currency: e.FeeAmount.CurrencyCode
              })
            }
          })
        }

        // Promotions
        if (item.PromotionList) {
          item.PromotionList.Promotion.forEach(e => {
            if (e.PromotionAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemPromotions',
                type: e.PromotionId,
                amount: e.PromotionAmount.CurrencyAmount,
                currency: e.PromotionAmount.CurrencyCode
              })
            }
          })
        }
      });
    });

    return report;
  }

  buildDataReport(res, type, accessToken, config) {
    const today = new Date();
    let date, report;
    const marketplaceName = config.marketplace_id ? amazonMarketplaces[config.marketplace_id].name : null;

    if (res.data.length === 0) {
      return [];
    }

    switch (type) {
      case '_GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_': // orders
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.purchase_date;
          delete fixed.purchase_date;

          return fixed;
        });
      case '_GET_MERCHANT_LISTINGS_DATA_': // inventory
        report = res.data;

        // Translate columns names: Spanish | German | French
        if (report[0]['ASIN 1'] || report[0]['SKU del vendedor'] || report[0]['Hndler-SKU'] || report[0]['sku-vendeur']) {
          report = report.map(datum => {
            const translated: any = {};
            Object.keys(datum).forEach(key => {
              const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
              translated[inventoryDictionary[key_] || key] = datum[key]; // translate key name if needed
            });

            // fix open_date
            if (translated.open_date.indexOf('/') > 0) {
              date = translated.open_date.substr(0, 10).split('/');
              translated.open_date = amazonMarketplaces[accessToken.marketplace].format
                .replace('YYYY', date[2])
                .replace('MM', date[0])
                .replace('DD', date[1]);
            }
            return translated;
          });
        }

        return report.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;
          fixed.asin = fixed.asin1;
          fixed.inventory_quantity = fixed.quantity;
          delete fixed.asin1;
          delete fixed.quantity;

          return fixed;
        });
      case '_GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE_': // returns
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.amazon_order_id = fixed.Order_ID;
          delete fixed.Order_ID;
          fixed.asin = fixed.ASIN;
          delete fixed.ASIN;
          fixed.date = new Date(fixed.Return_request_date + ' 00:00:00-0').toISOString().substr(0, 10);
          delete fixed.Return_request_date;
          fixed.Order_date = new Date(fixed.Order_date + ' 00:00:00-0').toISOString().substr(0, 10);

          return fixed;
        });
      case '_GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA_': // returns_FBA
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.amazon_order_id = fixed.order_id;
          delete fixed.order_id;
          fixed.date = fixed.return_date;
          delete fixed.return_date;
          fixed.quantity_returned_FBA = fixed.quantity;
          delete fixed.quantity;

          fixed.reason = fixed.reason.split('_').join(' ').toLowerCase();

          return fixed;
        });
      case '_GET_SELLER_FEEDBACK_DATA_': // feedback
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.amazon_order_id = fixed.Order_ID;
          delete fixed.Order_ID;

          // build date changed by EU or US (other) region
          date = fixed.Date.split('/');

          fixed.date = amazonMarketplaces[accessToken.marketplace].format
            .replace('YYYY', `20${date[2]}`)
            .replace('MM', date[0].length === 1 ? `0${date[0]}` : date[0])
            .replace('DD', date[1].length === 1 ? `0${date[1]}` : date[1]);

          delete fixed.Date;

          return fixed;
        });

      case '_GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA_': // inventory_FBA
      case '_GET_REFERRAL_FEE_PREVIEW_REPORT_': // estimated_fee
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;

          return fixed;
        });

      case '_GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA_': // estimated_fee_FBA
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.date = today;

          Object.keys(fixed).forEach(key => {
            fixed[key] = fixed[key] === '--' ? null : fixed[key];
          });

          return fixed;
        });

      case '_GET_FBA_INVENTORY_AGED_DATA_': // age_FBA
        return res.data.map(datum => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.snapshot_date;
          fixed.marketplace_name = marketplaceName;

          fixed.inventory_age = JSON.stringify({
            '0 to 90 days': fixed.inv_age_0_to_90_days || 0,
            '91 to 180 days': fixed.inv_age_91_to_180_days || 0,
            '181 to 270 days': fixed.inv_age_181_to_270_days || 0,
            '271 to 365 days': fixed.inv_age_271_to_365_days || 0,
            '365 plus days': fixed.inv_age_365_plus_days || 0
          });

          fixed.units_shipped = JSON.stringify({
            '0 to 90 days': fixed.units_shipped_last_7_days || 0,
            '91 to 180 days': fixed.units_shipped_last_30_days || 0,
            '181 to 270 days': fixed.units_shipped_last_60_days || 0,
            '271 to 365 days': fixed.units_shipped_last_90_days || 0
          });

          return fixed;
        });

      case '_GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA_': // inventory_events_FBA
        report = {};
        date = res.data[0]['snapshot-date'].substr(0, 10);

        res.data.forEach(event => {
          if (!(event.sku in report)) {
            report[event.sku] = {date, product_name: event['product-name']}
          }
          report[event.sku][event.disposition] = report[event.sku][event.disposition] ? report[event.sku][event.disposition] + Number(event.quantity) : Number(event.quantity);
        });

        return Object.keys(report).map(sku => ({sku, ...report[sku]}));
    }
  }

  async asyncReportStatus(userKey: string, accountId: string, config: any, reportInfo: string) {
    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token;

    try {
      const req = await this.request(accessToken, 'reports', 'search', {
        Version: '2009-01-01',
        Action: 'GetReportRequestList',
        'ReportRequestIdList.Id.1': reportInfo
      });

      if (req.HasNext === 'true') { // TODO handle pagination when we will got a case
        throw new Error('Investigate async pagination');
      }

      const reportStatus = req.ReportRequestInfo;
      if (reportStatus.ReportProcessingStatus === '_DONE_' || reportStatus.ReportProcessingStatus === '_DONE_NO_DATA_') {
        return reportStatus;
      }
      if (reportStatus.ReportProcessingStatus === '_CANCELLED_') {
        throw new Error('Report Cancelled');
      }
    } catch (error) {
      console.error(error);
      if (error.Code === 'RequestThrottled' || error.message.indexOf('RequestThrottled') > -1) {
        return false;
      }
      throw new Error('Report Polling error - ' + error.message);
    }

    return false;
  }

  async asyncReportData(userKey: string, accountId: string, config: any, reportInfo: any) {
    if (reportInfo.ReportProcessingStatus === '_DONE_NO_DATA_') {
      return [];
    }

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token;

    const content = await this.request(accessToken, 'reports', 'search', {
      Version: '2009-01-01',
      Action: 'GetReport',
      ReportId: reportInfo.GeneratedReportId
    });
    console.info('GeneratedReportId', reportInfo.GeneratedReportId);
    console.info('done downloading');

    return this.buildDataReport(content, reportInfo.ReportType, accessToken, config);
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: {
                   type: string,
                   marketplace_id?: string,
                   fields?: string[]
                 }): Promise<any> {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token;

    const today = new Date();
    const dayTime = 1000 * 60 * 60 * 24;

    let res;
    // sync data section
    switch (<any>config.type) {
      case 'fees':
        const earliest = new Date(today.getTime() - 179 * dayTime); // fees can fetch only 180 days back from today
        const latest = today; // case of end date in the future (because of dateRangeExclusive issue)
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }
        if (dateRange.end > latest) {
          dateRange.end = latest;
        }
        if (dateRange.start > dateRange.end) {
          return [];
        }

        Object.keys(dateRange).forEach(k => {
          const d = dateRange[k];
          d.setTime(d.getTime() - d.getTimezoneOffset() * 60 * 1000);
        });
        res = await this.request(accessToken, 'finances', 'search', {
          Version: '2015-05-01',
          Action: 'ListFinancialEvents',
          PostedAfter: dateRange.start.toISOString().substr(0, 10),
          PostedBefore: dateRange.end.toISOString().substr(0, 10)
        });

        if (!res) {
          return [];
        }
        return this.buildDataFees(res);
    }

    // async reports section
    const reportTypeName = {
      orders: '_GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_',
      inventory: '_GET_MERCHANT_LISTINGS_DATA_',
      estimated_fee: '_GET_REFERRAL_FEE_PREVIEW_REPORT_',
      inventory_FBA: '_GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA_',
      estimated_fee_FBA: '_GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA_',
      age_FBA: '_GET_FBA_INVENTORY_AGED_DATA_', // retrieve the newest snapshot date
      returns: '_GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE_',
      returns_FBA: '_GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA_',
      feedback: '_GET_SELLER_FEEDBACK_DATA_',
      inventory_events_FBA: '_GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA_',
    };

    if (!(config.type in reportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    // no live report live requests because of the Throttling issue
    if (config.fields) {
      return [];
    }

    if (config.type === 'inventory_events_FBA') { // enforce lifetime report, stupid Amazon founded 1994-07-05
      dateRange.start = new Date('1994-07-05');
    }

    if (amazonmwsListingsTypes.indexOf(config.type) > -1) { // if Listings report - only 1 marketplace per report. supported by queries.
      if (config.marketplace_id) {
        res = await this.request(accessToken, 'reports', 'submit', {
          Version: '2009-01-01',
          Action: 'RequestReport',
          ReportType: reportTypeName[config.type],
          'MarketplaceIdList.Id.1': config.marketplace_id
        });
      } else {
        throw new Error('Listings report must have marketplace_id')
      }
    } else {
      res = await this.request(accessToken, 'reports', 'submit', {
        Version: '2009-01-01',
        Action: 'RequestReport',
        ReportType: reportTypeName[config.type],
        StartDate: dateRange.start,
        EndDate: dateRange.end,
      });
    }

    return new AsyncDataResponse(res.ReportRequestInfo.ReportRequestId);
  }
}
