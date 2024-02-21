import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMWSAccount} from '../amazonmws.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {amazonMWSMarketplaces} from '../connectors/amazonmws/constants';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {admin} from '@pma-functions/core/src/firebase';
import md5 from 'js-md5';

export class AmazonMWSAPIClient {
  static rtdb: FirebaseDatabase;

  ref: admin.database.Reference = AmazonMWSAPIClient.rtdb
    .ref()
    .child('requests')
    .child('amazonmws')
    .child(this.account.id) as any;

  constructor(private account: AmazonMWSAccount, private client: any) {}

  async APILockRetryTime(marketplace_id: string): Promise<number> {
    let canRun = true;
    return new Promise<any>(async (resolve, reject) => {
      await this.ref.transaction(lock => {
        const restoreWait = 120;
        const currentTime = Math.floor(Date.now() / 1000);
        if (lock && Object.keys(lock).includes(marketplace_id)) {
          const time = currentTime - restoreWait;
          if (time > lock[marketplace_id].sec) {
            return {...lock, [marketplace_id]: {sec: currentTime}};
          } else {
            canRun = false;
            return;
          }
        } else {
          return {...lock, [marketplace_id]: {sec: currentTime}};
        }
      });
      resolve(canRun);
    });
  }

  createHash(otherParams: any) {
    return md5(otherParams);
  }

  async request(type: string, method: string, otherParams = {}, reportType?: string) {
    if (this.account.token.keys) {
      // #1663 added 2021-05-06
      throw new httpErrors.Unauthorized(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }

    console.info('requesting Amazon SP', this.account.token, type, method, otherParams);

    let json, data;
    try {
      json = await this.client.callAPI(otherParams);
    } catch (e) {
      console.error(e);
      if (
        e.message.includes('exceeding limit of 17 per 5 minutes') || // creating report request limit
        (type === 'reports' &&
          method === 'submit' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.includes('You exceeded your quota'))) || // creating report failed because of throttling
        (type === 'finances' &&
          method === 'search' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.includes('You exceeded your quota')))
      ) {
        throw new TryAgainSoonError(e.message);
      }
      if (e.OriginalError && e.OriginalError.Code === 'AccessDenied') {
        // TODO old MWS API error structure, will update when seeing it again
        throw new httpErrors.Unauthorized(
          'Please ensure you have minimum required access to the Amazon Account to get data. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/connecting-to-amazon-mws'
        ); // readable authorization error #2499
      }
      throw new Error(e.message);
    }

    const extras = [];
    let nextToken;
    switch (type) {
      case 'finances': // fees request (only shipment events)
        nextToken = json.NextToken;
        data = json.FinancialEvents.ShipmentEventList;
        json = Array.isArray(data) ? data : [data]; // if one item it is an object, not array
        if (nextToken) {
          // fees pagination
          extras.push(new PaginationComplexResponse(nextToken));
        }
        break;
    }

    return new DataResponse(json, extras);
  }

  async requestSync(type: string, method: string, otherParams: any) {
    let pagination: PaginationComplexResponse | null = new PaginationComplexResponse(0);
    const started = Date.now();
    let data: any[] = [];
    while (pagination) {
      if (pagination.page) {
        otherParams.query.NextToken = pagination.page;
      }
      let req;
      try {
        if ((Date.now() - started) / 1000 / 60 > 6) {
          // run sync 6 minutes and then create new run
          console.log('in before timeout');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        req = await this.request(type, method, otherParams);
      } catch (e) {
        if (e instanceof TryAgainSoonError) {
          console.log('in tryAgainSoon');
          return new DataResponse(data, [new PaginationComplexResponse(pagination.page)]);
        }
        throw e;
      }

      data = data.concat(req.data);
      pagination = req.extras.length > 0 ? (req.extras[0] as PaginationComplexResponse) : null;
    }
    return new DataResponse(data);
  }

  async userMarketplaces() {
    const marketplacesReq: DataResponse = await this.request('sellers', 'search', {
      operation: 'sellers.getMarketplaceParticipations',
    });

    return subsetFields(
      marketplacesReq.data.map((m: any) => m.marketplace.id),
      Object.keys(amazonMWSMarketplaces)
    );
  }

  async childToParentAsin(marketplacesToAsins: any) {
    const childToParentAsin: Dictionary = {};
    await Promise.all(
      Object.keys(marketplacesToAsins).map(async marketplace => {
        await Promise.all(
          chunkArray([...marketplacesToAsins[marketplace]], 20).map(async asinsChunk => {
            const productsReq = await this.request('products', 'search', {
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
    return marketplacesToAsins;
  }

  async createReport(body: any, type?: string) {
    const req = await this.request(
      'reports',
      'submit',
      {
        operation: 'reports.createReport',
        body: body,
      },
      type
    );
    return new AsyncDataResponse(req.data.reportId);
  }

  async getReportStatus(reportInfo: any) {
    const status = await this.request('reports', 'search', {
      operation: 'reports.getReport',
      path: {
        reportId: reportInfo,
      },
    });
    return status.data;
  }

  async downloadReport(reportStatus: any) {
    const report_document = await this.request('reports', 'search', {
      operation: 'reports.getReportDocument',
      path: {
        reportDocumentId: reportStatus.reportDocumentId,
      },
    });

    const options = {json: !reportStatus.isJSON};
    const json = await this.client.download(report_document.data, options);
    console.info('done downloading');

    return new DataResponse(reportStatus.isJSON ? JSON.parse(json) : json);
  }

  async fees(otherParams: any) {
    const req = await this.requestSync('finances', 'search', {
      operation: 'finances.listFinancialEvents',
      ...otherParams,
    });

    if (!req.data) {
      return new DataResponse([]);
    }

    return req;
  }

  async spByMarketplaceReport(reportType: string, marketplace_id: string, otherParams = {}, type?: string) {
    const body = {
      reportType,
      marketplaceIds: [marketplace_id],
      ...otherParams,
    };

    if (type === 'sales_and_traffic_by_asin') {
      const canRun = await this.APILockRetryTime(marketplace_id);
      console.log('canRun', canRun);
      if (!canRun) {
        throw new httpErrors.InternalServerError('reportData returned an array');
      }
    }

    return this.createReport(body, type);
  }

  async spReport(reportType: string, dateRange: DateRange) {
    const body = {
      reportType,
      dataStartTime: dateRange.start,
      dataEndTime: dateRange.end,
      marketplaceIds: this.account.marketplaces,
    };

    return this.createReport(body);
  }
}
