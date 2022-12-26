import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import {EbayAccount, EbayOAuthProvider} from './ebay.oauth';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import * as express from 'express';
import {pageViewMiddleware} from '../../http/middlewares/pageview.middleware';
import {errorMiddleware} from '../../http/middlewares/error.middleware';
import * as functions from 'firebase-functions';
import {accountsService, sql} from '../../services';
import * as crypto from 'crypto';

type EbayType = 'orders' | 'profiles' | 'traffic_day' | 'traffic_listing' | 'items' | 'item_variations';

export interface EbayReportDataConfig extends ReportDataConfig {
  type: EbayType;
  page?: string | number;
}

export class EbayConnector extends DataConnector<EbayAccount, EbayOAuthProvider> {
  mainKey = 'ebayId';

  isCurrencySupported = true;

  firstCronDays = 90;

  // dateRangeSensitive = 59; // Can only query 90 day at a time, but decrease to 60 because of traffic_day add 30 days to dateRange.start

  lifetimeReporting: any = {
    items: ['date', ['ItemID']],
    item_variations: ['date', ['ItemID', 'variation']],
    profiles: ['date', ['ebayId']],
  };
  dateRangeExclusive = new Set<EbayType>(['orders']);

  tablesPriority = ['items']; // TODO add 'traffic_day' when traffic reports will be live again
  tablesJoin = {
    item_variations: {
      items: {
        isUnique: true,
        keys: ['ItemID'],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1CCxHmpX0ZkwIbfQMuv13g-LIotDtwIt6kcTR-f48t6XCHLrObxGtZYE0',
    deploymentId: 'AKfycbzKSXD-PGJJYLK0TntMgMKYPdqSeyluF9xVcMWsNMRaNsRi-iXTpWJR',
    templateId: '35b1764b-0e4b-4b78-b669-a4398f0dd9b1',
  };

  reportTypes: EbayType[] = ['orders', 'profiles', 'traffic_day', 'traffic_listing', 'items', 'item_variations'];

  constructor() {
    super('ebay', new EbayOAuthProvider());
    this.init();
  }

  PDTTimezone = 'America/Los_Angeles'; // issue #2361 - all dates must be converted to PDT timezone.

  // convert date: YYYYMMDD to YYYY-MM-DD
  trafficToDate(date: string): string {
    return date.substr(0, 4) + '-' + date.substr(4, 2) + '-' + date.substr(6, 2);
  }

  async reportData(
    account: EbayAccount,
    dateRange: DateRange,
    config: EbayReportDataConfig
  ): Promise<AsyncDataResponse> {
    // let marketplace: string, beforLastUpdatedDate: Date, metricsKeys: any; // TODO uncomment when traffic reports will be live again

    // prevent user to run ConnectorReport because of calls limit
    if ('fields' in config && (config.type === 'traffic_day' || config.type === 'traffic_listing')) {
      return new DataResponse([]);
    }

    const today = new Date();
    const latest = new Date(new Date().toLocaleString('en-US', {timeZone: this.PDTTimezone})); // 'today' in eBay timezone

    let req: DataResponse, res: any, data: any, report: any[], earliest, start, end;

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
          return new DataResponse([]);
        }
        start = new Date(dateRange.start).toISOString();
        end = new Date(dateRange.end).toISOString();

        // request orders
        req = await this.provider.request(
          (config.page as string) || 'sell/fulfillment/v1/order',
          account.token,
          config.type,
          {
            limit: 200,
            filter: `creationdate:[${start}..${end}]`,
          },
          Boolean(config.page)
        );
        res = req.data;

        report = [];
        res.orders.map((order: any) => {
          order.cancelStatus = order.cancelStatus.cancelState;
          delete order.pricingSummary;
          delete order.paymentSummary;
          delete order.fulfillmentHrefs;

          const shipTo = order.fulfillmentStartInstructions.find(
            (f: any) => f.fulfillmentInstructionsType === 'SHIP_TO'
          );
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
              ...order,
            });
          });
        });
        report.forEach(item => delete item.lineItems);

        return new DataResponse(report, req.extras, this.PDTTimezone);
      case 'profiles':
        req = await this.provider.request('sell/analytics/v1/seller_standards_profile', account.token, config.type);
        res = req.data;

        data = res.standardsProfiles.filter((standardsProfile: any) => standardsProfile.metrics);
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

        report = data.map((d: any) => ({
          date: toShortISO(today),
          ...d,
        }));

        return new DataResponse(report);
      /** Traffic reports will shutdown until eBay will provide the new API (estimated - Q1 2021 https://github.com/AmitMY/pma-auth/issues/1102#issuecomment-655310314)
       *  For now the reports will return an empty array and the fields will hidden **/
      case 'traffic_day':
      //   // to avoid internal Error - dateRange.start must be before lastUpdatedDate - tasker request +30 days
      //   beforLastUpdatedDate = new Date(today.getTime() - 30 * dayTime);
      //   if (dateRange.start > beforLastUpdatedDate) {
      //     dateRange.start = beforLastUpdatedDate;
      //   }
      //
      //   // can fetch 2 years back (365 * 2) in chunks of 90, controlled by dateSensitivity
      //   earliest = new Date(today.getTime() - 365 * 2 * dayTime);
      //   if (dateRange.start < earliest) {
      //     dateRange.start = earliest;
      //   }
      //
      //   // because of error: 'Neither the start date nor the end date can be in the future', and beforLastUpdatedDate is never today...
      //   if (dateRange.end > latest) {
      //     dateRange.end = latest;
      //   }
      //
      //   if (dateRange.start > dateRange.end) {
      //     return new DataResponse([]);
      //   }
      //   // traffic report today is in YYYYMMDD string
      //   start = toShortISO(dateRange.start).split('-').join('');
      //   end = toShortISO(dateRange.end).split('-').join('');
      //
      //   // move that code out when we will know all the marketplaces Site names (in traffic listing too).
      //   if (ebayMarketplacesMap[account.site]) {
      //     marketplace = ebayMarketplacesMap[account.site];
      //   } else return new DataResponse([]);
      //
      //   req = await this.provider.request('sell/analytics/v1/traffic_report', account.token, config.type, {
      //     filter: `marketplace_ids:{${marketplace}},date_range:[${start}..${end}]`,
      //     dimension: 'day',
      //     metric: subsetFields(ebayTrafficMetrics, config.fields, ['CLICK_THROUGH_RATE', 'LISTING_IMPRESSION_SEARCH_RESULTS_PAGE']).join(',')
      //   });
      //   res = req.data;
      //
      //   metricsKeys = res.header.metrics;
      //   report = res.records.map((row: any) => {
      //     row.marketplace_id = marketplace;
      //
      //     const d_date = row.dimensionValues[0].value;
      //     row.date = this.trafficToDate(d_date);
      //     delete row.dimensionValues;
      //
      //     // duplicate code because weird CLICK_THROUGH_RATE miscalculate
      //     for (let i = 0; i < row.metricValues.length; i++) {
      //       row[metricsKeys[i].key] = row.metricValues[i].value === 'null' ? null : row.metricValues[i].value;
      //     }
      //     delete row.metricValues;
      //
      //     row.CLICK_THROUGH_RATE /= 100;
      //     row.CLICKS = row.CLICK_THROUGH_RATE ? Math.round(row.LISTING_IMPRESSION_SEARCH_RESULTS_PAGE * row.CLICK_THROUGH_RATE) : 0;
      //
      //     return row;
      //   });
      //
      //   return new DataResponse(report);
      // // TODO In issue #262 we ask ebay to support daily or enlarge the limit
      // // version that report date range in commits versions
      case 'traffic_listing':
        // // to avoid NULL data - dateRange.end must be before lastUpdatedDate - so tasker request the day that 30 days before today
        // beforLastUpdatedDate = new Date(today.getTime() - 30 * dayTime);
        // if (dateRange.end > beforLastUpdatedDate) {
        //   dateRange.start = beforLastUpdatedDate;
        //   dateRange.end = beforLastUpdatedDate;
        // }
        //
        // // can fetch 2 years back (365 * 2)
        // earliest = new Date(today.getTime() - 365 * 2 * dayTime);
        // if (dateRange.start < earliest) {
        //   dateRange.start = earliest;
        // }
        // if (dateRange.start > dateRange.end) {
        //   return new DataResponse([]);
        // }
        // // traffic report day is in YYYYMMDD string
        // end = toShortISO(dateRange.end).split('-').join('');
        //
        // // report listing by day (only end date) - request listing report per day
        // if (ebayMarketplacesMap[account.site]) {
        //   marketplace = ebayMarketplacesMap[account.site];
        // } else return new DataResponse([]);
        //
        // req = await this.provider.request('sell/analytics/v1/traffic_report', account.token, config.type, {
        //   filter: `marketplace_ids:{${marketplace}},date_range:[${end}..${end}]`,
        //   dimension: 'listing',
        //   metric: subsetFields(ebayTrafficMetrics, config.fields).join(',')
        // });
        // res = req.data;
        //
        // if (res.records.length === 0) return new DataResponse([]);
        //
        // metricsKeys = res.header.metrics;
        // const listingNames = res.dimensionMetadata[0].metadataRecords;
        //
        // report = res.records.map((row: any) => {
        //   row.marketplace_id = marketplace;
        //
        //   row.listing_id = row.dimensionValues[0].value;
        //   delete row.dimensionValues;
        //   row.listing_name = (listingNames.find((name: any) => name.value.value === row.listing_id)).metadataValues[0].value;
        //
        //   row.date = dateRange.end;
        //
        //   // duplicate code because weird CLICK_THROUGH_RATE miscalculate
        //   for (let i = 0; i < row.metricValues.length; i++) {
        //     row[metricsKeys[i].key] = row.metricValues[i].value === 'null' ? null : row.metricValues[i].value;
        //   }
        //   delete row.metricValues;
        //
        //   row.CLICK_THROUGH_RATE /= 100;
        //   row.CLICKS = row.CLICK_THROUGH_RATE ? row.LISTING_IMPRESSION_SEARCH_RESULTS_PAGE * row.CLICK_THROUGH_RATE : 0;
        //
        //   return row;
        // });
        //
        // return new DataResponse(report);

        return new DataResponse([]);
      // TODO multi tables report will help here
      case 'items':
      case 'item_variations':
        // GetMyeBaySelling
        req = await this.provider.xmlRequest(account.token, 'items', config.page as number);
        res = req.data;

        if (!res.GetMyeBaySellingResponse.ActiveList) {
          return new DataResponse([]);
        }

        data = res.GetMyeBaySellingResponse.ActiveList.ItemArray.Item;
        data = Array.isArray(data) ? data : [data]; // if single item it not an array

        // remove all appearances of .text in data array (array of json objects)
        data.forEach((d: any) => this.provider.xmlobj2json(d));

        if (config.type === 'items') {
          report = data.map((item: any) => {
            item.date = toShortISO(today);

            if (item.Variations) {
              item.isVariations = true; // flag for filtering in template
            }
            delete item.Variations;
            delete item.SellerProfiles;

            return item;
          });
        } else {
          // config.type is item_variations
          report = data
            .filter((item: any) => item.Variations)
            .map((item: any) => {
              let variations = item.Variations.Variation;
              variations = Array.isArray(variations) ? variations : [variations]; // if single variation

              return variations.map((variation: any) => {
                variation.date = toShortISO(today);
                variation.ItemID = item.ItemID;

                const variationQuantity = variation.Quantity ?? 0;
                variation.QuantityAvailable = variationQuantity - variation.SellingStatus.QuantitySold;

                variation.SellingStatus_CurrentPrice = variation.StartPrice;
                variation.variation =
                  variation.VariationSpecifics.NameValueList.Name +
                  ': ' +
                  variation.VariationSpecifics.NameValueList.Value;
                delete variation.VariationSpecifics;
                delete variation.VariationTitle;

                return variation;
              });
            })
            .reduce((a: any[], b: any[]) => a.concat(b), []);
        }

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  async marketplaceAccountDeletion(req: express.Request, res: express.Response) {
    console.log('body', JSON.stringify(req.body));

    const userId = req.body.notification.data.userId;
    const accountId = `ebay-${userId}`;
    const account = await accountsService.accountRef(accountId).get();

    if (!account.exists) {
      res.status(200).send("Account doesn't exists");
      return;
    }

    await accountsService.deleteAccount(accountId);
    for (const type of this.reportTypes) {
      const tableName = `${this.type}_${type}`;
      await sql.remove(tableName, {[this.mainKey]: userId});
    }

    res.status(201).send('');
  }

  async marketplaceAccountDeletionValidation(req: express.Request, res: express.Response) {
    const challenge_code = req.query.challenge_code || '';
    console.log('challenge_code', challenge_code);

    // calculate challengeResponse
    const responseHash = crypto
      .createHash('sha256')
      .update(challenge_code as string)
      .update(this.provider.config.verificationToken)
      .update(this.provider.config.accountDeletionEndpoint)
      .digest('hex');
    const challengeResponse = Buffer.from(responseHash).toString();

    res.status(200).json({challengeResponse});
  }

  // eBay data retention webhook
  // https://developer.ebay.com/marketplace-account-deletion
  exportMarketplaceAccountDeletion(runTimeOpts: functions.RuntimeOptions) {
    const app = express();
    app.use(pageViewMiddleware(this.type, 'delete_account', 'MarketplaceAccountDeletion ' + this.title)); // Track Page View
    app.get('/', this.marketplaceAccountDeletionValidation.bind(this));
    app.post('/', this.marketplaceAccountDeletion.bind(this));
    app.use(errorMiddleware); // Handle errors
    return functions.runWith(runTimeOpts).https.onRequest(app);
  }

  exports(runTimeOpts: functions.RuntimeOptions): {[key: string]: any} {
    const exports = super.exports(runTimeOpts);
    exports.deleteAccount = this.exportMarketplaceAccountDeletion(runTimeOpts);

    return exports;
  }
}
