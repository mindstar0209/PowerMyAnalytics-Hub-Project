import {AmazonMWSAccount} from '../../../amazonmws.account';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {otherParams} from './_baseSalesAndTrafficReport';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSByMarketplaceReportConfig} from './util';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import md5 from 'js-md5';
import {Bucket, Storage} from '@google-cloud/storage';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {BaseReports} from './_baseReports';
import {sql} from '@pma-functions/core/src/services';

export class AmazonMWSSalesAndTrafficByAsin extends BaseReports {
  type = 'sales_and_traffic_by_asin';
  reportType = 'GET_SALES_AND_TRAFFIC_REPORT';

  isLive = true;
  bucket!: Bucket;

  constructor(protected storage: Storage) {
    super();
    if ('bucket' in this.storage) {
      this.bucket = this.storage.bucket('live-reports-buckets') as unknown as Bucket;
    }
  }

  createHash(otherParams: any, marketplace_id: string) {
    const combinedParams = {otherParams, marketplace_id};
    const jsonString = JSON.stringify(combinedParams);
    return md5(jsonString);
  }

  async getOrdersRows(account: AmazonMWSAccount, asin: string, dateRange: DateRange) {
    return await sql.query(
      `SELECT item_price,product_name FROM amazonmws_orders WHERE account_id="${
        account.id
      }" AND asin="${asin}" AND date BETWEEN "${toShortISO(dateRange.start)}" AND "${toShortISO(
        dateRange.end
      )} 23:59:59"`
    );
  }

  private reportFile(account: AmazonMWSAccount, params: any, marketplace_id: string) {
    const hash = this.createHash(params, marketplace_id);
    const fileName = `amazonmws/${account.id}/${hash}.json`;
    return this.bucket.file(fileName);
  }

  async buildData(
    res: DataResponse,
    config: AmazonMWSByMarketplaceReportConfig,
    account: AmazonMWSAccount,
    dateRange: DateRange
  ): Promise<DataResponse> {
    const data = res.data.salesAndTrafficByAsin ?? [];
    const date = toShortISO(dateRange.start);
    const sales_and_traffic_by_asin = await Promise.all(
      data.map(async (item: any) => {
        const {sku, salesByAsin, trafficByAsin} = item;
        const parent_asin = item.parentAsin;
        const asin = item.childAsin;

        delete salesByAsin.orderedProductSales;

        const orders = await this.getOrdersRows(account, asin, dateRange);
        const orderedProductSales = orders.reduce((accumulator: any, currentPrice: any) => {
          return accumulator + currentPrice.item_price;
        }, 0);
        const title = orders[0]?.product_name;

        return {
          date,
          parent_asin,
          asin,
          sku,
          salesByAsin,
          trafficByAsin,
          orderedProductSales,
          title,
        };
      })
    );

    const params = otherParams(dateRange);
    const file = this.reportFile(account, params, config.marketplace_id);
    const dataStr = JSON.stringify(sales_and_traffic_by_asin);
    await file.save(dataStr, {gzip: true, metadata: {'Content-Encoding': 'gzip'}});

    return new DataResponse(sales_and_traffic_by_asin);
  }

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    const params = otherParams(dateRange);
    const file = this.reportFile(account, params, config.marketplace_id);
    const [exists] = await file.exists();
    if (exists) {
      const data = await file.download();
      let json = JSON.parse(String(data));
      if (json) {
        return new DataResponse(json);
      } else {
        while (!json) {
          const data = await file.download();
          json = JSON.parse(String(data));
          if (!json) {
            console.log('Invalid JSON, waiting for valid data...');
            await new Promise(resolve => setTimeout(resolve, 10000));
          }
        }
        return new DataResponse(json);
      }
    }
    await file.save(JSON.stringify(''), {gzip: true, metadata: {'Content-Encoding': 'gzip'}});
    // build data saves async response in bucket
    return client.spByMarketplaceReport(this.reportType, config.marketplace_id, params, this.type);
  }

  queries(account: AmazonMWSAccount) {
    return [];
  }

  reportQueries(account: AmazonMWSAccount): Dictionary[] {
    return super.queries(account);
  }
}
