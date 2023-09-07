import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {AmazonMWSAccount, AmazonMWSOAuthProvider} from './amazonmws.oauth';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {fixKeysName} from '../../../../shared/utils/fix-keys-name/fix-keys-name';
import {
  amazonMWSFeedbackDictionary,
  amazonMWSFieldsLegacyToAPI,
  amazonMWSInventoryDictionary,
  amazonMWSMarketplaces,
  amazonMWSReportTypeName,
  amazonMWSReturnReason,
  amazonMWSReturnsDictionary,
} from './amazonmws.config';
import {Task} from '../../background/tasker/tasker';
import * as admin from 'firebase-admin';
import {AuthorizationError, BadRequestError, TryAgainSoonResetAuxiliaryError} from '../../utils/errors/errors';
import {chunkArray} from '../../../../shared/utils/chunk-array/chunk-array';
import {accountsService} from '../../services';
import {ReportFilter, ReportFilterConditionGroup} from '../../../../shared/types/filter/filter';
import {Request} from 'express';
import {ProviderAccountDocument} from '../base/account.document';
import {FieldsMapper} from '../../utils/fields-mapper/fields-mapper';

type AmazonMWSType =
  | 'fees'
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
  | 'excess_inventory_FBA'
  | 'sales_and_traffic';
const amazonMWSTypes: AmazonMWSType[] = [
  'fees',
  'orders',
  'returns',
  'reimb',
  'estimated_fee_FBA',
  'returns_FBA',
  'feedback',
  'inventory_events_FBA',
];
const amazonMWSListingsTypes: AmazonMWSType[] = [
  'inventory',
  'estimated_fee',
  'inventory_FBA',
  'excess_inventory_FBA',
  'sales_and_traffic',
];

const noFBAError = `In the account setup you have added your account without FBA.
If your account supports FBA reporting, please go to https://hub.powermyanalytics.com/organizations?provider=amazonmws and re-add your account.
Make sure "Using FBA" is marked as "Yes"`;

const noRegionFBAError = (type: string) =>
  `Either your account is European, for which "${type}" reports are not supported, or ${noFBAError}`;

export interface AmazonMWSReportDataConfig extends ReportDataConfig {
  type: AmazonMWSType;
  marketplace_id?: string;
  page?: string;
}

export class AmazonMWSConnector extends DataConnector<
  AmazonMWSAccount,
  AmazonMWSOAuthProvider,
  AmazonMWSReportDataConfig
> {
  wwwConnectorId = 'amazon';

  isCurrencySupported = true;

  asyncPollingWait = 45000; // Maximum request quota - 10 requests, Restore rate - One request every 45 seconds, Hourly request quota - 80 requests per hour
  forcedCache = new Set([...amazonMWSTypes, ...amazonMWSListingsTypes]); // All amazon reports are cached because of joins

  lifetimeReporting: any = {
    // inventory: ['date', ['account_id', 'seller_sku', 'marketplace_id']],
    estimated_fee: ['date', ['account_id', 'seller_sku', 'marketplace_id']],
    // inventory_FBA: ['date', ['account_id', 'sku', 'marketplace_id']],
    estimated_fee_FBA: ['date', ['account_id', 'sku']],
    excess_inventory_FBA: ['date', ['account_id', 'sku', 'marketplace_id']],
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
    excess_inventory_FBA: Infinity,
  };
  dateRangeExclusive = new Set<AmazonMWSType>(['fees', 'orders', 'returns', 'reimb', 'returns_FBA', 'feedback']);
  manualBackfillIgnoreTypes = new Set<AmazonMWSType>([
    'estimated_fee_FBA',
    'returns',
    'reimb',
    'returns_FBA',
    'feedback',
    'inventory_events_FBA',
    'inventory',
    'estimated_fee',
    'inventory_FBA',
    'excess_inventory_FBA',
  ]);

  dateRangeInvariant = new Set<AmazonMWSType>(['inventory', 'inventory_FBA']);

  tablesPriority = ['orders'];
  tablesJoin = {
    feedback: {
      orders: {
        isUnique: true,
        keys: ['amazon_order_id'],
      },
    },
    orders: {
      returns: {
        keys: ['amazon_order_id'],
      },
      returns_FBA: {
        keys: ['amazon_order_id', 'sku'],
      },
      fees: {
        keys: ['amazon_order_id', 'sku'],
        filters: [['category', '=', 'ItemFees']],
      },
    },
    inventory: {
      estimated_fee: {
        keys: ['seller_sku', 'marketplace_id'],
        onlyLastRow: true,
      },
    },
    inventory_FBA: {
      estimated_fee_FBA: {
        keys: ['sku'],
        onlyLastRow: true,
      },
    },
    excess_inventory_FBA: {
      inventory_FBA: {
        isUnique: true,
        keys: ['sku', 'marketplace_id'],
      },
    },
  };

  noQueriesCustomErrors = {
    excess_inventory_FBA: noRegionFBAError('excess_inventory_FBA'),
    inventory_FBA: noFBAError,
  };

  dataStudioConfig = {
    sourceNames: ['AMAZON'],
    appsScriptId: '1wa87ViTLkCgrJ-GPkvRCAYdCYqb-sB5NP9C5AulzyGhMgMJ-DKhEzoFA',
    deploymentId: 'AKfycbxR5HcCy7_IVCg3_lK2CczPRIeg0OFLcUBorchFdfd8ut-sTHRPjYUX',
    templateId: '0036e6c6-fbc5-4bad-8719-400ee59bce5c',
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
      tables: ['returns'],
      label: 'Return Reason',
      description: 'Readable Return Reason',
      dataType: 'STRING',
      dependencies: ['Return_reason'],
      semantics: {
        conceptType: 'DIMENSION',
        semanticGroup: 'TEXT',
      },
      faker: {
        class: 'CUSTOM',
        customCsv:
          'apparel too large, apparel too small, did not like color, accidental order, better price available, changed mind, damaged during shipping, defective or does not work, incompatible or not useful, incorrect item recieved, missing parts or accessories, no longer needed or wanted, not as described, performance or quality not adequate, unauthorized purchase',
        subclass: 'word',
      },
    });

    return schema;
  }

  async accountConfig(account: AmazonMWSAccount): Promise<ConfigItem[]> {
    if (account.token.keys) {
      // #1663 added 2021-05-06
      throw new AuthorizationError(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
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
        ],
      },
    ];
  }

  buildDataFees(res: any[]) {
    const report: any[] = [];

    res.filter(Boolean).forEach(order => {
      // if one item in order it is an object. more - it is an array.
      const items = Array.isArray(order.ShipmentItemList) ? order.ShipmentItemList : [order.ShipmentItemList];

      items.forEach((item: any) => {
        const data = {
          date: order.PostedDate,
          amazon_order_id: order.AmazonOrderId,
          OrderItemId: item.OrderItemId,
          sku: item.SellerSKU,
        };

        // Charges
        if (item.ItemChargeList) {
          item.ItemChargeList.forEach((e: any) => {
            if (e.ChargeAmount.CurrencyAmount !== 0) {
              report.push({
                ...data,
                category: 'ItemCharges',
                type: e.ChargeType,
                amount: e.ChargeAmount.CurrencyAmount,
                currency: e.ChargeAmount.CurrencyCode,
              });
            }
          });
        }

        // Fees
        if (item.ItemFeeList) {
          const feeArray = Array.isArray(item.ItemFeeList) ? item.ItemFeeList : [item.ItemFeeList];
          feeArray.forEach((e: any) => {
            if (e.FeeAmount.CurrencyAmount !== 0) {
              report.push({
                ...data,
                category: 'ItemFees',
                type: e.FeeType,
                amount: e.FeeAmount.CurrencyAmount * -1,
                currency: e.FeeAmount.CurrencyCode,
              });
            }
          });
        }

        // Promotions
        if (item.PromotionList) {
          item.PromotionList.forEach((e: any) => {
            if (e.PromotionAmount.CurrencyAmount !== 0) {
              report.push({
                ...data,
                category: 'ItemPromotions',
                type: e.PromotionId,
                amount: e.PromotionAmount.CurrencyAmount,
                currency: e.PromotionAmount.CurrencyCode,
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

    if (res.length === 0) {
      return [];
    }
    if (type !== 'GET_SALES_AND_TRAFFIC_REPORT') {
      // Make sure there are no shifted, bad reports resulted
      for (const datum of res) {
        const isShiftedPrice = datum.price && isNaN(datum.price);
        const isShiftedBusinessPrice = datum['Business Price'] in datum && isNaN(datum['Business Price']);
        if (isShiftedPrice || isShiftedBusinessPrice) {
          throw new TryAgainSoonResetAuxiliaryError('Bad report data, please try again later');
        }
      }
    }

    switch (type) {
      case 'GET_FLAT_FILE_ALL_ORDERS_DATA_BY_ORDER_DATE_GENERAL': // orders
        report = res.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.purchase_date;
          delete fixed.purchase_date;

          return fixed;
        });

        // get parent asin
        const channelToAsins: Dictionary<Set<string>> = {};
        report.forEach((datum: any) => {
          // collect child asins by sales channel
          const salesChannel = datum.sales_channel;
          if (channelToAsins[salesChannel]) {
            channelToAsins[salesChannel].add(datum.asin);
          } else {
            channelToAsins[salesChannel] = new Set([datum.asin]);
          }
        });

        const marketplacesToAsins: Dictionary<Set<string>> = {};
        Object.keys(channelToAsins).forEach(channel => {
          // resolve channel to marketplace, query only the ones that we familiar with
          const marketplace = Object.values(amazonMWSMarketplaces).find(m => m.sales_channel === channel);
          if (marketplace && marketplace.sales_channel) {
            marketplacesToAsins[marketplace.id] = channelToAsins[channel];
          }
        });

        const asinsCount = Object.values(marketplacesToAsins)
          .map(s => s.size)
          .reduce((a, b) => a + b, 0);
        if (asinsCount > 100) {
          // only reports with this amount of asins will get the parent asin data, for now (2020-07-08) - throttling limit
          return report;
        }

        const childToParentAsin: Dictionary = {};
        await Promise.all(
          Object.keys(marketplacesToAsins).map(async marketplace => {
            await Promise.all(
              chunkArray([...marketplacesToAsins[marketplace]], 20).map(async asinsChunk => {
                const productsReq = await this.provider.request(account, 'products', 'search', {
                  operation: 'catalogItems.searchCatalogItems',
                  query: {
                    keywords: asinsChunk,
                    marketplaceIds: marketplace,
                    includedData: ['variations'],
                    pageSize: 20, // no pagination because the asins chunk is also 20
                  },
                });

                const productsRes = productsReq.data.items || [];
                productsRes.forEach((p: any) => {
                  const VariationParent = p.variations.find((v: any) => v.variationType === 'CHILD');
                  if (VariationParent) {
                    childToParentAsin[p.asin] = VariationParent.asins[0];
                  }
                });
              })
            );
          })
        );

        // update order parent asin
        report.forEach(datum => {
          datum.parent_asin = childToParentAsin[datum.asin] || null;
        });

        return report;
      case 'GET_MERCHANT_LISTINGS_DATA': // inventory
        report = res;

        // Translate columns names: Spanish | German | French | Italian
        if (report[0]['ASIN 1'] || !report[0]['price']) {
          report = report.map(datum => {
            const translated: any = {};
            Object.keys(datum).forEach(key => {
              // eslint-disable-next-line no-control-regex
              // TODO check and update dictionary for other languages with non non ascii characters
              // const key_ = key.replace(/[^\x00-\x7F]/g, ''); // remove non ascii characters
              translated[amazonMWSInventoryDictionary[key] || key] = datum[key]; // translate key name if needed
            });

            // fix open_date
            if (translated.open_date && translated.open_date.indexOf('/') > 0) {
              date = translated.open_date.substr(0, 10).split('/');
              translated.open_date = amazonMWSMarketplaces[account.marketplace].format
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

          if (isNaN(fixed.quantity) || (fixed.pending_quantity && isNaN(fixed.pending_quantity))) {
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
      case 'GET_FLAT_FILE_RETURNS_DATA_BY_RETURN_DATE': // returns
        report = res;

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

          if (!Number(fixed.Return_quantity)) {
            // getting the name in the quantity field (amazon oder id: 112-9839305-4540205, account: amazonmws-A36V129THKWMHL)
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

      case 'GET_FBA_REIMBURSEMENTS_DATA': // reimb
        return res.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = fixed.approval_date;

          return fixed;
        });

      case 'GET_FBA_FULFILLMENT_CUSTOMER_RETURNS_DATA': // returns_FBA
        return res.map((datum: any) => {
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
      case 'GET_SELLER_FEEDBACK_DATA': // feedback
        report = res;

        // define marketplace for converting date
        let marketPlace = account.marketplace;
        if (report[0]['Fecha']) {
          // spanish feedback but the default market place is USA, convert date like Spain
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

      case 'GET_FBA_MYI_UNSUPPRESSED_INVENTORY_DATA': // inventory_FBA
        return res.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;

          return fixed;
        });

      case 'GET_REFERRAL_FEE_PREVIEW_REPORT': // estimated_fee
        return res.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;
          fixed.marketplace_name = marketplaceName;

          Object.keys(fixed).forEach(key => {
            fixed[key] = fixed[key] === '--' ? null : fixed[key];
          });

          return fixed;
        });

      case 'GET_FBA_ESTIMATED_FBA_FEES_TXT_DATA': // estimated_fee_FBA
        return res.map((datum: any) => {
          const fixed = fixKeysName(datum);
          fixed.date = today;

          Object.keys(fixed).forEach(key => {
            fixed[key] = fixed[key] === '--' ? null : fixed[key];
          });

          return fixed;
        });

      case 'GET_FBA_FULFILLMENT_INVENTORY_SUMMARY_DATA': // inventory_events_FBA
        const data: Dictionary<any> = {};

        res.forEach((event: any) => {
          const eventDate = event['snapshot-date'].substr(0, 10);
          if (!(event.sku in data)) {
            data[event.sku] = {};
          }
          if (!(eventDate in data[event.sku])) {
            data[event.sku][eventDate] = {date: eventDate, sku: event.sku, product_name: event['product-name']};
          }
          data[event.sku][eventDate][event.disposition] =
            (data[event.sku][eventDate][event.disposition] || 0) + Number(event.quantity);
        });

        return Object.values(data)
          .map(datum => Object.values(datum))
          .reduce((a: any[], b: any[]) => a.concat(b), []);

      case 'GET_FBA_INVENTORY_PLANNING_DATA': // excess_inventory_FBA
        const fieldsMapper = new FieldsMapper(amazonMWSFieldsLegacyToAPI);

        return fieldsMapper.buildData(res).map((datum: any) => {
          const fixed = fixKeysName(datum, true);

          fixed.date = fixed.snapshot_date;
          fixed.marketplace_name = marketplaceName;

          fixed.inventory_age = JSON.stringify({
            '0 to 90 days': fixed.inv_age_0_to_90_days || 0,
            '91 to 180 days': fixed.inv_age_91_to_180_days || 0,
            '181 to 270 days': fixed.inv_age_181_to_270_days || 0,
            '271 to 365 days': fixed.inv_age_271_to_365_days || 0,
            '365 plus days': fixed.inv_age_365_plus_days || 0,
          });

          fixed.units_shipped = JSON.stringify({
            'last 7 days': fixed.units_shipped_last_7_days || 0,
            'last 30 days': fixed.units_shipped_last_30_days || 0,
            'last 60 days': fixed.units_shipped_last_60_days || 0,
            'last 90 days': fixed.units_shipped_last_90_days || 0,
          });

          return fixed;
        });

      case 'GET_SALES_AND_TRAFFIC_REPORT':
        return res.salesAndTrafficByDate;
    }
  }

  async asyncReportStatus(account: AmazonMWSAccount, dateRange: DateRange, config: any, reportInfo: any) {
    let req: DataResponse;
    try {
      req = await this.provider.request(account, 'reports', 'search', {
        operation: 'reports.getReport',
        path: {
          reportId: reportInfo,
        },
      });
    } catch (error) {
      console.error(error);
      if (
        error.code === 'RequestThrottled' ||
        error.message.indexOf('RequestThrottled') > -1 ||
        error.message.indexOf('Request is throttled') > -1 ||
        error.message.indexOf('You exceeded your quota') > -1
      ) {
        return false;
      }
      throw error;
    }

    const reportStatus = req.data;
    if (reportStatus.processingStatus === 'DONE' || reportStatus.processingStatus === 'CANCELLED') {
      // CANCELLED is equal to "done no data"
      return reportStatus;
    }
    if (reportStatus.processingStatus === 'FATAL') {
      throw new TryAgainSoonResetAuxiliaryError('Report Cancelled, Retry'); // #1949
    }

    return false;
  }

  async asyncReportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: any,
    reportInfo: any,
    reportStatus: any
  ) {
    if (reportStatus.processingStatus === 'CANCELLED') {
      console.info('Report has no data');
      return new DataResponse([]);
    }

    const report_document = await this.provider.request(account, 'reports', 'search', {
      operation: 'reports.getReportDocument',
      path: {
        reportDocumentId: reportStatus.reportDocumentId,
      },
    });
    let res, report;
    if (reportStatus.reportType === 'GET_SALES_AND_TRAFFIC_REPORT') {
      res = await this.provider.client(account).download(report_document.data, {json: false});
      report = await this.buildDataReport(JSON.parse(res), reportStatus.reportType, account, config);
    } else {
      res = await this.provider.client(account).download(report_document.data, {json: true});
      console.info('done downloading');
      report = await this.buildDataReport(res, reportStatus.reportType, account, config);
    }
    return new DataResponse(report);
  }

  async reportData(
    account: AmazonMWSAccount,
    dateRange: DateRange,
    config: AmazonMWSReportDataConfig
  ): Promise<DataResponse> {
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

        const otherParams = config.page
          ? {query: {NextToken: config.page}}
          : {
              query: {
                PostedAfter: toShortISO(dateRange.start),
                PostedBefore: toShortISO(dateRange.end),
              },
            };

        req = await this.provider.requestSync(account, 'finances', 'search', {
          operation: 'finances.listFinancialEvents',
          ...otherParams,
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

    if (amazonMWSListingsTypes.indexOf(config.type) > -1) {
      // if Listings report - only 1 marketplace per report. supported by queries.
      if (config.marketplace_id) {
        req = await this.provider.request(account, 'reports', 'submit', {
          operation: 'reports.createReport',
          body: {
            reportType: amazonMWSReportTypeName[config.type],
            marketplaceIds: [config.marketplace_id],
            dataStartTime: dateRange.start,
            dataEndTime: dateRange.end,
            reportOptions: {dateGranularity: 'DAY'},
            ResponseGroup: 'CompetitivePricing',
          },
        });
      } else {
        throw new Error('Listings report must have marketplace_id');
      }
    } else {
      if (config.type === 'inventory_events_FBA') {
        return new DataResponse([]); // TODO report is deprecated #3800
      }

      req = await this.provider.request(account, 'reports', 'submit', {
        operation: 'reports.createReport',
        body: {
          reportType: amazonMWSReportTypeName[config.type],
          dataStartTime: dateRange.start,
          dataEndTime: dateRange.end,
          marketplaceIds: account.marketplaces,
        },
      });
    }

    res = req.data;
    return new AsyncDataResponse(res.reportId);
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
    amazonMWSTypes.forEach(t => (tasks[t] = configs));

    const isSupported = (m: string, t: string) => {
      const s = amazonMWSMarketplaces[m] ? amazonMWSMarketplaces[m].unSupportedReports : null;
      return !s || !s.has(t);
    };

    amazonMWSListingsTypes.forEach(
      t =>
        (tasks[t] = marketplaces
          .filter(m => isSupported(m, t))
          .map(c => ({
            [this.mainKey]: account.id,
            marketplace_id: c,
          })))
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

  reportTypeFilter(type: AmazonMWSType, config: any): ReportFilter | null {
    // config could be an array (Sheets) or a string (DS)
    const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
    if (!status) {
      return null;
    }

    const conditionGroups: ReportFilterConditionGroup[] = [
      {
        includeExclude: 'include',
        conditions: [
          {
            field: 'order_status',
            operator: 'in',
            value: status.split(','),
          },
        ],
      },
    ];

    if (status.indexOf('Shipped') > -1) {
      // all "Shipped..." statuses
      conditionGroups.push({
        includeExclude: 'include',
        conditions: [
          {
            field: 'order_status',
            operator: 'startsWith',
            value: 'Shipped',
          },
        ],
      });
    }

    if (status.indexOf('Pending') > -1) {
      // all "Pending..." statuses
      conditionGroups.push({
        includeExclude: 'include',
        conditions: [
          {
            field: 'order_status',
            operator: 'startsWith',
            value: 'Pending',
          },
        ],
      });
    }

    const orderTypeFilter: ReportFilter = {conditionGroups};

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
    if ('Return_reason' in data[0]) {
      // if field in requested fields
      for (const datum of data) {
        datum.reason_ = amazonMWSReturnReason[datum.Return_reason] || datum.Return_reason; // Return_reason forced by dependencies for reason_
      }
    }

    return data;
  }
}
