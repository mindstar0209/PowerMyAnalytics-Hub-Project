import {AmazonMWSAccount} from '../../../amazonmws.account';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {AmazonMWSByMarketplaceReportConfig, SATParams, queriesByMarketplace} from './util';
import {AmazonMWSAuth} from '../../../auth/amazonmws.auth';
import {md5} from 'js-md5';
import {Bucket, Storage} from '@google-cloud/storage';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {toShortISO} from '@pma/shared/utils/date/date';
import {sql} from '@pma-functions/core/src/services';
import {BaseReports} from './_amazonMWSBaseReports';
import {wait} from '@pma/shared/utils/wait/wait';

export class AmazonMWSSalesAndTrafficByAsin extends BaseReports {
  type = 'sales_and_traffic_by_asin';
  reportType = 'GET_SALES_AND_TRAFFIC_REPORT';
  isJSON = true;

  isLive = true;
  bucket!: Bucket;
  storage!: Storage;
  dataAvailabilityDescription = 'This report is available for the past 2 years';
  dataAvailabilityDays = {start: 0, end: 729};
  maxReportDays = 729;
  isDateRangeExclusive = false;

  setStorage(storage: Storage) {
    this.storage = storage;
    if ('bucket' in this.storage) {
      this.bucket = this.storage.bucket('live-reports-buckets') as unknown as Bucket;
    }
    return this;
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
        const orderedProductSales = salesByAsin.orderedProductSales.amount;

        delete salesByAsin.orderedProductSales;

        const propertiesToDivideBy100 = [
          'browserSessionPercentage',
          'mobileAppSessionPercentage',
          'sessionPercentage',
          'browserPageViewsPercentage',
          'mobileAppPageViewsPercentage',
          'pageViewsPercentage',
          'buyBoxPercentage',
        ];
        propertiesToDivideBy100.forEach(property => {
          trafficByAsin[property] /= 100;
        });

        const orders = await this.getOrdersRows(account, asin, dateRange);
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

    const params = SATParams(dateRange);
    const file = this.reportFile(account, params, config.marketplace_id);
    const dataStr = JSON.stringify(sales_and_traffic_by_asin);
    await file.save(dataStr, {gzip: true, metadata: {'Content-Encoding': 'gzip'}});

    return new DataResponse(sales_and_traffic_by_asin);
  }

  private async generateData(file: any) {
    const data = await file.download();
    return JSON.parse(String(data));
  }

  async report(account: AmazonMWSAccount, dateRange: DateRange, config: AmazonMWSByMarketplaceReportConfig) {
    const client = AmazonMWSAuth.getClient(account);
    const params = SATParams(dateRange);
    const file = this.reportFile(account, params, config.marketplace_id);
    const [exists] = await file.exists();
    if (exists) {
      let json = await this.generateData(file);
      if (json !== 'pending') {
        return new DataResponse(json);
      } else {
        while (json === 'pending') {
          json = await this.generateData(file);
          console.log('Waiting for valid data...');
          await wait(10000);
        }
        return new DataResponse(json);
      }
    }
    await file.save(JSON.stringify('pending'));
    // build data saves async response in bucket
    return client.spByMarketplaceReport(this.reportType, config.marketplace_id, params);
  }

  queries(account: AmazonMWSAccount) {
    return [];
  }

  reportQueries(account: AmazonMWSAccount): Dictionary[] {
    return queriesByMarketplace(account, '');
  }
}
