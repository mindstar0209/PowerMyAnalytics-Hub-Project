import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {AmazonMWSAccount, AmazonMWSOAuthProvider} from './amazonmws.oauth';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {fixKeysName} from '../../utils/fix-keys-name/fix-keys-name';
import {amazonMWSFeedbackDictionary, amazonMWSInventoryDictionary, amazonMWSMarketplaces, amazonMWSReportTypeName, amazonMWSReturnReason, amazonMWSReturnsDictionary} from './amazonmws.config';
import {Task} from '../../background/tasker/tasker';
import * as admin from 'firebase-admin';
import {AuthorizationError, BadRequestError, TryAgainSoonResetAuxiliaryError} from '../../utils/errors/errors';
import {chunkArray} from '../../utils/chunk-array/chunk-array';
import {accountsService} from '../../services';
import {ReportFilterCondition, ReportFilters} from '../base/report/base.report';
import {Request} from 'express';
import {ProviderAccountDocument} from '../base/account.document';

type AmazonMWSType =
  'fees'
  | 'orders'
  | 'estimated_fee_FBA'
  | 'returns'
  | 'reimb'
  | 'returns_FBA'
  | 'feedback'
  | 'inventory_events_FBA'
  | 'inventory'
  | 'estimated_fee'
  | 'inventory_FBA'
  | 'age_FBA'
  | 'excess_inventory_FBA';
const amazonMWSTypes: AmazonMWSType[] = ['fees', 'orders', 'returns', 'reimb', 'estimated_fee_FBA', 'returns_FBA', 'feedback', 'inventory_events_FBA'];
const amazonMWSListingsTypes: AmazonMWSType[] = ['inventory', 'estimated_fee', 'inventory_FBA', 'age_FBA', 'excess_inventory_FBA'];

const noFBAError = `In the account setup you have added your account without FBA.
If your account supports FBA reporting, please go to https://hub.powermyanalytics.com/organizations?provider=amazonmws and re-add your account.
Make sure "Using FBA" is marked as "Yes"`;

const noRegionFBAError = (type: string) => `Either your account is European, for which "${type}" reports are not supported, or ${noFBAError}`;

export interface AmazonMWSReportDataConfig extends ReportDataConfig {
  type: AmazonMWSType;
  marketplace_id?: string;
  page?: string;
}

export class AmazonMWSConnector extends DataConnector<AmazonMWSAccount, AmazonMWSOAuthProvider, AmazonMWSReportDataConfig> {
  isCurrencySupported = true;

  asyncPollingWait = 45000; // Maximum request quota - 10 requests, Restore rate - One request every 45 seconds, Hourly request quota - 80 requests per hour
  forcedCache = new Set([...amazonMWSTypes, ...amazonMWSListingsTypes]); // All amazon reports are cached because of joins

  lifetimeReporting: any = {
    // inventory: ['date', ['account_id', 'seller_sku', 'marketplace_id']],
    estimated_fee: ['date', ['account_id', 'seller_sku', 'marketplace_id']],
    // inventory_FBA: ['date', ['account_id', 'sku', 'marketplace_id']],
    estimated_fee_FBA: ['date', ['account_id', 'sku']],
    age_FBA: ['date', ['account_id', 'sku', 'marketplace_id']],
    excess_inventory_FBA: ['date', ['account_id', 'sku', 'marketplace_id']]
  };

  dateRangeSensitive = {
    fees: 180,
    returns: 60,
    reimb: 60,
    orders: 30,
    inventory_events_FBA: 60, // no limit by amazon, just to prevent timeout...
    inventory: Infinity,
    estimated_fee: Infinity,
    inventory_FBA: Infinity,
    estimated_fee_FBA: Infinity,
    age_FBA: Infinity,
    excess_inventory_FBA: Infinity,
  };
  dateRangeExclusive = new Set<AmazonMWSType>(['fees', 'orders', 'returns', 'reimb', 'returns_FBA', 'feedback']);
  manualBackfillIgnoreTypes = new Set<AmazonMWSType>(['estimated_fee_FBA', 'returns', 'reimb', 'returns_FBA', 'feedback', 'inventory_events_FBA', 'inventory', 'estimated_fee', 'inventory_FBA', 'age_FBA', 'excess_inventory_FBA']);

  dateRangeInvariant = new Set<AmazonMWSType>(['inventory', 'inventory_FBA']);

  tablesPriority = ['orders'];
  tablesJoin = {
    feedback: {
      orders: {
        isUnique: true,
        keys: ['amazon_order_id']
      }
    },
    orders: {
      returns: {
        keys: ['amazon_order_id']
      },
      returns_FBA: {
        keys: ['amazon_order_id', 'sku']
      },
      fees: {
        keys: ['amazon_order_id', 'sku'],
        filters: [['category', '=', 'ItemFees']]
      }
    },
    inventory: {
      estimated_fee: {
        keys: ['seller_sku', 'marketplace_id'],
        onlyLastRow: true
      }
    },
    inventory_FBA: {
      estimated_fee_FBA: {
        keys: ['sku'],
        onlyLastRow: true
      }
    },
    excess_inventory_FBA: {
      inventory_FBA: {
        isUnique: true,
        keys: ['sku', 'marketplace_id']
      }
    }
  };

  noQueriesCustomErrors = {
    age_FBA: noRegionFBAError('age_FBA'),
    excess_inventory_FBA: noRegionFBAError('excess_inventory_FBA'),
    inventory_FBA: noFBAError
  };

  dataStudioConfig = {
    appsScriptId: '1wa87ViTLkCgrJ-GPkvRCAYdCYqb-sB5NP9C5AulzyGhMgMJ-DKhEzoFA',
    deploymentId: 'AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX',
    templateId: '0036e6c6-fbc5-4bad-8719-400ee59bce5c'
  };

  reportTypes: AmazonMWSType[] = amazonMWSTypes.concat(amazonMWSListingsTypes);

  constructor() {
    super('amazonmws', new AmazonMWSOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    schema.push({
      name: 'reason_', // preserve old formula name
      tables: [
        'returns'
      ],
      label: 'Return Reason',
      description: 'Readable Return Reason',
      dataType: 'STRING',
      dependencies: [
        'Return_reason',
      ],
      semantics: {
        conceptType: 'DIMENSION',
        semanticGroup: 'TEXT'
      }
    });

    return schema;
  }

  async accountConfig(account: AmazonMWSAccount): Promise<ConfigItem[]> {
    if (account.token.keys) { // #1663 added 2021-05-06
      throw new AuthorizationError('Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.');
    }
    try {
      const marketplaces = await this.provider.userMarketplaces(account);
      await accountsService.update(this.provider.id(account), {marketplaces});
    } catch (e) {
      if (!account.marketplaces) {
        throw e;
      }
    }

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [
          {label: '>> Shipped (Recommended)', value: 'Shipped'},
          {label: 'Pending', value: 'Pending'},
          {label: 'Complete', value: 'Complete'},
          {label: 'On Trial', value: 'On Trial'},
          {label: 'Cancelled', value: 'Cancelled'},
          {label: 'Shipping', value: 'Shipping'},
        ]
      }
    ];
  }

  buildDataFees(res: any[]) {
    const report: any[] = [];

    res.filter(Boolean).forEach(order => {
      // if one item in order it is an object. more - it is an array.
      const items = Array.isArray(order.ShipmentItemList.ShipmentItem) ? order.ShipmentItemList.ShipmentItem : [order.ShipmentItemList.ShipmentItem];

      items.forEach((item: any) => {
        const data = {
          date: order.PostedDate,
          amazon_order_id: order.AmazonOrderId,
          OrderItemId: item.OrderItemId,
          sku: item.SellerSKU
        };

        // Charges
        if (item.ItemChargeList) {
          item.ItemChargeList.ChargeComponent.forEach((e: any) => {
            if (e.ChargeAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemCharges',
                type: e.ChargeType,
                amount: e.ChargeAmount.CurrencyAmount,
                currency: e.ChargeAmount.CurrencyCode
              });
            }
          });
        }

        // Fees
        if (item.ItemFeeList) {
          const feeArray = Array.isArray(item.ItemFeeList.FeeComponent) ? item.ItemFeeList.FeeComponent : [item.ItemFeeList.FeeComponent];
          feeArray.forEach((e: any) => {
            if (e.FeeAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemFees',
                type: e.FeeType,
                amount: e.FeeAmount.CurrencyAmount * (-1),
                currency: e.FeeAmount.CurrencyCode
              });
            }
          });
        }

        // Promotions
        if (item.PromotionList) {
          item.PromotionList.Promotion.forEach((e: any) => {
            if (e.PromotionAmount.CurrencyAmount !== '0.0') {
              report.push({
                ...data,
                category: 'ItemPromotions',
                type: e.PromotionId,
                amount: e.PromotionAmount.CurrencyAmount,
                currency: e.PromotionAmount.CurrencyCode
              });
            }
          });
        }
      });
    });

    return report;
  }

  async buildDataReport(res: any, type: string, account: AmazonMWSAccount, config: any) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let date: any[], report: any[];
    const marketplaceName = config.marketplace_id ? amazonMWSMarketplaces[config.marketplace_id].name : null;

    if (res.data.length === 0) {
      return [];
    }

    switch (type) {
      case '_GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_': // orders
        report = res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.purchase_date;
          delete fixed.purchase_date;

          return fixed;
        });

        // get parent asin
        const channelToAsins: Dictionary<Set<string>> = {};
        report.forEach((datum: any) => { // collect child asins by sales channel
          const salesChannel = datum.sales_channel;
          if (channelToAsins[salesChannel]) {
            channelToAsins[salesChannel].add(datum.asin);
          } else {
            channelToAsins[salesChannel] = new Set([datum.asin]);
          }
        });

        const marketplacesToAsins: Dictionary<Set<string>> = {};
        Object.keys(channelToAsins).forEach(channel => { // resolve channel to marketplace, query only the ones that we familiar with
          const marketplace = Object.values(amazonMWSMarketplaces).find(m => m.sales_channel === channel);
          if (marketplace && marketplace.sales_channel) {
            marketplacesToAsins[marketplace.id] = channelToAsins[channel];
          }
        });

        const asinsCount = Object.values(marketplacesToAsins).map(s => s.size).reduce((a, b) => a + b, 0);
        if (asinsCount > 100) { // only reports with this amount of asins will get the parent asin data, for now (2020-07-08) - throttling limit
          return report;
        }

        const childToParentAsin: Dictionary = {};
        await Promise.all(Object.keys(marketplacesToAsins).map(async marketplace => {
          await Promise.all(chunkArray([...marketplacesToAsins[marketplace]], 5).map(async asinsChunk => {
            const otherParams: Dictionary = {};
            asinsChunk.forEach((asin, index) => otherParams[`IdList.Id.${index + 1}`] = asin);
            // https://docs.developer.amazonservices.com/en_UK/products/Products_GetMatchingProductForId.html
            const productsReq = await this.provider.requestSync(account, 'products', 'search', {
              Version: '2011-10-01',
              Action: 'GetMatchingProductForId',
              IdType: 'ASIN',
              MarketplaceId: marketplace,
              ...otherParams
            });
            const productsRes = productsReq.data;
            productsRes.forEach((p: any) => {
              if (p.status === 'ClientError') { // deleted listing - https://sellercentral.amazon.com/cu/case-dashboard/view-case?caseID=7140639121
                console.error(p.Error.Code + ' ' + p.Error.Message);
              } else {
                const VariationParent = p.Products.Product.Relationships.VariationParent;
                if (VariationParent) {
                  childToParentAsin[p.Id] = VariationParent.Identifiers.MarketplaceASIN.ASIN;
                }
              }
            });
          }));
        }));

        // update order parent asin
        report.forEach(datum => {
          datum.parent_asin = childToParentAsin[datum.asin] || null;
        });

        return report;
      case '_GET_MERCHANT_LISTINGS_DATA_': // inventory
        report = res.data;

        // Translate columns names: Spanish | German | French | Italian
        if (report[0]['ASIN 1'] || !report[0]['price']) {
          report = report.map(datum => {
            const translated: any = {};
            Object.keys(datum).forEach(key => {
              // eslint-disable-next-line no-control-regex
              const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
              translated[amazonMWSInventoryDictionary[key_] || key] = datum[key]; // translate key name if needed
            });

            // fix open_date
            if (translated.open_date && translated.open_date.indexOf('/') > 0) {
              date = translated.open_date.substr(0, 10).split('/');
              translated.open_date = amazonMWSMarketplaces[account.marketplace || account.token.marketplace].format
                .replace('XX', date[2].substr(0, 2)) // split and take Year first 2 digits
                .replace('YY', date[2].substr(2, 2)) // ... last 2 digits
                .replace('MM', date[0])
                .replace('DD', date[1]);
            }
            return translated;
          });
        }

        return report.map(datum => {
          const fixed = fixKeysName(datum);

          if (isNaN(fixed.quantity) || isNaN(fixed.pending_quantity)) {
            throw new BadRequestError('quantity should be a number');
          }

          fixed.date = today;
          fixed.marketplace_name = marketplaceName;
          fixed.asin = fixed.asin1;
          fixed.inventory_quantity = Number(fixed.quantity);
          delete fixed.asin1;
          delete fixed.quantity;

          return fixed;
        });
      case '_GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE_': // returns
        report = res.data;

        // amazon changed the names of the fields for some users
        if (report[0]['Item Name']) {
          report = report.map(datum => {
            const translated: any = {};
            Object.keys(datum).forEach(key => {
              translated[amazonMWSReturnsDictionary[key] || key] = datum[key]; // replace key name if needed
            });

            return translated;
          });
        }

        return report.map((datum: any) => {
          const fixed = fixKeysName(datum);

          if (!Number(fixed.Return_quantity)) { // getting the name in the quantity field (amazon oder id: 112-9839305-4540205, account: amazonmws-A36V129THKWMHL)
            throw new Error('return quantity should be a number');
          }

          fixed.amazon_order_id = fixed.Order_ID;
          delete fixed.Order_ID;
          fixed.asin = fixed.ASIN;
          delete fixed.ASIN;
          fixed.date = new Date(fixed.Return_request_date + ' 00:00:00-0').toISOString().substr(0, 10);
          delete fixed.Return_request_date;
          fixed.Order_date = new Date(fixed.Order_date + ' 00:00:00-0').toISOString().substr(0, 10);

          return fixed;
        });

      case '_GET_FBA_REIMBURSEMENTS_DATA_': // reimb
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.approval_date;

          return fixed;
        });

      case '_GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA_': // returns_FBA
        return res.data.map((datum: any) => {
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
        report = res.data;

        // define marketplace for converting date
        let marketPlace = account.marketplace || account.token.marketplace;
        if (report[0]['Fecha']) { // spanish feedback but the default market place is USA, convert date like Spain
          marketPlace = 'A1RKKUPIHCS9HS';
        }

        // translate
        if (report[0]['日付'] || report[0]['Datum'] || report[0]['Fecha']) {
          report = report.map(datum => {
            const translated: any = {};
            Object.keys(datum).forEach(key => {
              translated[amazonMWSFeedbackDictionary[key] || key] = datum[key]; // replace key name if needed
            });

            return translated;
          });
        }

        return report.map((datum: any) => {

          const fixed = fixKeysName(datum);

          fixed.amazon_order_id = fixed.Order_ID;
          delete fixed.Order_ID;

          // build date changed by EU or US (other) region
          if (fixed.Date.indexOf('.') > -1) {
            fixed.Date = fixed.Date.split('.').join('/');
          }
          date = fixed.Date.split('/');

          fixed.date = amazonMWSMarketplaces[marketPlace].format
            .replace('XX', '20') // 21st century
            .replace('YY', date[2])
            .replace('MM', date[0].length === 1 ? `0${date[0]}` : date[0])
            .replace('DD', date[1].length === 1 ? `0${date[1]}` : date[1]);

          delete fixed.Date;

          return fixed;
        });

      case '_GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA_': // inventory_FBA
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;

          return fixed;
        });

      case '_GET_REFERRAL_FEE_PREVIEW_REPORT_': // estimated_fee
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;

          Object.keys(fixed).forEach(key => {
            fixed[key] = fixed[key] === '--' ? null : fixed[key];
          });

          return fixed;
        });

      case '_GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA_': // estimated_fee_FBA
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;

          Object.keys(fixed).forEach(key => {
            fixed[key] = fixed[key] === '--' ? null : fixed[key];
          });

          return fixed;
        });

      case '_GET_FBA_INVENTORY_AGED_DATA_': // age_FBA
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.snapshot_date;
          fixed.marketplace_name = marketplaceName;

          // remove currency from fields that type should be Number ('EUR 0.0' to 0.0)
          if (fixed.sales_price.indexOf(' ') || fixed.your_price.indexOf(' ')) {
            fixed.sales_price = fixed.sales_price ? fixed.sales_price.split(' ')[1] : fixed.sales_price;
            fixed.your_price = fixed.your_price ? fixed.your_price.split(' ')[1] : fixed.your_price;
            // the important fields are sales_price,your_price. comment the others because of all the checking.
            // fixed.lowest_price_new = fixed.lowest_price_new ? fixed.lowest_price_new.split(' ')[1] : fixed.lowest_price_new;
            // fixed.lowest_price_used = fixed.lowest_price_used ? fixed.lowest_price_used.split(' ')[1] : fixed.lowest_price_used;
            // fixed.projected_ltsf_6_mo = fixed.projected_ltsf_6_mo ? fixed.projected_ltsf_6_mo.split(' ')[1] : fixed.projected_ltsf_6_mo;
            // fixed.projected_ltsf_12_mo = fixed.projected_ltsf_12_mo ? fixed.projected_ltsf_12_mo.split(' ')[1] : fixed.projected_ltsf_12_mo;
          }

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
        const data: Dictionary<any> = {};

        res.data.forEach((event: any) => {
          const eventDate = event['snapshot-date'].substr(0, 10);
          if (!(event.sku in data)) {
            data[event.sku] = {};
          }
          if (!(eventDate in data[event.sku])) {
            data[event.sku][eventDate] = {date: eventDate, sku: event.sku, product_name: event['product-name']};
          }
          data[event.sku][eventDate][event.disposition] = (data[event.sku][eventDate][event.disposition] || 0) + Number(event.quantity);
        });

        return Object.values(data).map(datum => Object.values(datum))
          .reduce((a: any[], b: any[]) => a.concat(b), []);

      case '_GET_EXCESS_INVENTORY_DATA_': // excess_inventory_FBA
        return res.data.map((datum: any) => {
          const fixed = fixKeysName(datum, true);
          fixed.your_price = fixed.your_price ? fixed.your_price.split(' ')[1] : fixed.your_price;

          fixed.sku = fixed.msku;
          delete fixed.msku;

          fixed.marketplace_name = marketplaceName;

          return fixed;
        });
    }
  }

  async asyncReportStatus(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any) {
    let req: DataResponse;
    try {
      req = await this.provider.request(account, 'reports', 'search', {
        Version: '2009-01-01',
        Action: 'GetReportRequestList',
        'ReportRequestIdList.Id.1': reportInfo
      });
    } catch (error) {
      console.error(error);
      if (error.Code === 'RequestThrottled'
        || error.message.indexOf('RequestThrottled') > -1
        || error.message.indexOf('Request is throttled') > -1
        || error.message.indexOf('You exceeded your quota') > -1) {
        return false;
      }
      throw error;
    }

    const res = req.data;

    const reportStatus = res.ReportRequestInfo;
    if (reportStatus.ReportProcessingStatus === '_DONE_' || reportStatus.ReportProcessingStatus === '_DONE_NO_DATA_') {
      return reportStatus;
    }
    if (reportStatus.ReportProcessingStatus === '_CANCELLED_') {
      throw new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'); // #1949
    }

    return false;
  }

  async asyncReportData(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any, reportStatus: any) {
    if (reportStatus.ReportProcessingStatus === '_DONE_NO_DATA_') {
      console.info('Report has no data');
      return new DataResponse([]);
    }

    const req = await this.provider.request(account, 'reports', 'search', {
      Version: '2009-01-01',
      Action: 'GetReport',
      ReportId: reportStatus.GeneratedReportId
    });
    console.info('GeneratedReportId', reportStatus.GeneratedReportId);
    console.info('done downloading');

    const res = req.data;
    const report: any[] = await this.buildDataReport(res, reportStatus.ReportType, account, config);

    return new DataResponse(report);
  }

  async reportData(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSReportDataConfig): Promise<DataResponse> {
    const today = new Date();

    // no live report live requests because of the Throttling issue
    if (config.fields) {
      return new DataResponse([]);
    }

    let req: DataResponse, res: any, report: any[];
    // sync data section
    switch (config.type) {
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
          return new DataResponse([]);
        }

        dateRange.start.setTime(dateRange.start.getTime() - dateRange.start.getTimezoneOffset() * 60 * 1000);
        dateRange.end.setTime(dateRange.end.getTime() - dateRange.end.getTimezoneOffset() * 60 * 1000);

        const otherParams = config.page ? {NextToken: config.page} : {
          PostedAfter: toShortISO(dateRange.start),
          PostedBefore: toShortISO(dateRange.end)
        };

        req = await this.provider.requestSync(account, 'finances', 'search', {
          Version: '2015-05-01',
          Action: config.page ? 'ListFinancialEventsByNextToken' : 'ListFinancialEvents',
          ...otherParams
        });
        res = req.data;

        if (!res) {
          return new DataResponse([]);
        }

        report = this.buildDataFees(res);

        return new DataResponse(report, req.extras);
    }

    if (!(config.type in amazonMWSReportTypeName)) {
      throw new Error('Report type: ' + config.type + ' is unknown');
    }

    const params: any = {};
    if (config.type === 'returns' || config.type === 'reimb') {
      const marketplaces = account.marketplaces || [];
      marketplaces.forEach((m, index) => {
        params[`MarketplaceIdList.Id.${index + 1}`] = m;
      });
    }

    if (amazonMWSListingsTypes.indexOf(config.type) > -1) { // if Listings report - only 1 marketplace per report. supported by queries.
      if (config.marketplace_id) {
        req = await this.provider.request(account, 'reports', 'submit', {
          Version: '2009-01-01',
          Action: 'RequestReport',
          ReportType: amazonMWSReportTypeName[config.type],
          'MarketplaceIdList.Id.1': config.marketplace_id
        });
      } else {
        throw new Error('Listings report must have marketplace_id');
      }
    } else {
      req = await this.provider.request(account, 'reports', 'submit', {
        Version: '2009-01-01',
        Action: 'RequestReport',
        ReportType: amazonMWSReportTypeName[config.type],
        StartDate: dateRange.start,
        EndDate: dateRange.end,
        ...params // returns report date range
      });
    }

    res = req.data;
    return new AsyncDataResponse(res.ReportRequestInfo.ReportRequestId);
  }

  canRun(task: Task, management: any): boolean {
    if (task.type === 'fees') {
      return true;
    }

    const date = management[task.refId] || 0;
    return Date.now() - this.asyncPollingWait > date;
  }

  localPreRun(task: Task, management: any, exists = false): void {
    if (exists) {
      if (!(task.refId in management)) {
        management[task.refId] = 0;
      }
      management[task.refId] = Math.max(management[task.refId], task.time);
    } else {
      management[task.refId] = Date.now();
    }
  }

  async preRun(task: Task, managerRef: admin.database.Reference): Promise<void> {
    if (task.type !== 'fees') {
      const dateRef = managerRef.child(task.refId);
      await dateRef.set(Date.now());
    }

    return super.preRun(task, managerRef);
  }

  queries(account: AmazonMWSAccount): Dictionary<any[]> {
    const marketplaces = account.marketplaces || [];

    const isFBA = account.isFBA !== 'false'; // isFBA true also if it undefined (for old users)

    const configs = [{[this.mainKey]: account.id}];

    const tasks: Dictionary<Omit<AmazonMWSReportDataConfig, keyof ReportDataConfig>[]> = {};
    amazonMWSTypes.forEach(t => tasks[t] = configs);

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m].unSupportedReports;
      return !s || !s.has(t);
    };

    amazonMWSListingsTypes.forEach(t => tasks[t] = marketplaces
      .filter(m => isSupported(m, t))
      .map(c => ({
        [this.mainKey]: account.id,
        marketplace_id: c
      }))
    ); // single marketplace per request

    // filter out FBA reports for non-FBA sellers
    if (!isFBA) {
      Object.keys(tasks).forEach(key => {
        if (key.indexOf('FBA') > -1) {
          delete tasks[key];
        }
      });
    }

    return tasks;
  }

  reportTypeFilter(type: AmazonMWSType, config: any): ReportFilters | null {
    // config could be an array (Sheets) or a string (DS)
    const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
    if (!status) {
      return null;
    }

    const conditions: ReportFilterCondition[] = [
      {
        field: 'order_status',
        operator: 'in',
        value: status.split(',')
      }
    ];

    if (status.indexOf('Shipped') > -1) { // all "Shipped..." statuses
      conditions.push({
        field: 'order_status',
        operator: 'startsWith',
        value: 'Shipped'
      });
    }

    if (status.indexOf('Pending') > -1) { // all "Pending..." statuses
      conditions.push({
        field: 'order_status',
        operator: 'startsWith',
        value: 'Pending'
      });
    }

    const orderTypeFilter: ReportFilters = {
      behaviorIncludeExclude: 'include',
      behaviorAndOr: 'or',
      conditions
    };

    switch (type) {
      case 'orders':
        return orderTypeFilter;
    }

    return null;
  }

  async formatReportData(data: Dictionary[], account: ProviderAccountDocument) {
    if (data.length === 0) {
      return [];
    }

    // determine if in returns report and should resolve return reason code
    if ('Return_reason' in data[0]) { // if field in requested fields
      for (const datum of data) {
        datum.reason_ = amazonMWSReturnReason[datum.Return_reason] || datum.Return_reason; // Return_reason forced by dependencies for reason_
      }
    }

    return data;
  }
}
