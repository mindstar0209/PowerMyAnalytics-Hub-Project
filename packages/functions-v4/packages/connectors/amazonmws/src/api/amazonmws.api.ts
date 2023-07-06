import {
  AsyncDataResponse,
  DataResponse,
  PaginationComplexResponse,
} from '@pma-functions/connectors-base/src/data-response/data-response';
import {AmazonMwsAccount} from '../amazonmws.account';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {amazonMWSMarketplaces, amazonMWSReportTypeName} from '../connectors/amazonmws/constants';
import {clientId} from '../auth/amazonmws.auth';
import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import * as httpErrors from 'http-errors';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {chunkArray} from '@pma/shared/utils/chunk-array/chunk-array';
const SellingPartnerAPI = require('amazon-sp-api');

export class AmazonMwsAPIClient {
  aws_access_key_id = 'AKIAQMI26I5PM3AOTZOK';
  aws_secret_access_key = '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';
  aws_selling_partner_role = 'arn:aws:iam::026363184990:role/SellingPartnerAPIRole';

  constructor(private account: AmazonMwsAccount) {}

  async request(type: string, method: string, otherParams = {}) {
    if (this.account.token.keys) {
      // #1663 added 2021-05-06
      throw new httpErrors.Unauthorized(
        'Private developer keys are no longer allowed because of Amazon policy, Please reconnect to the account in the hub.'
      );
    }
    console.info('requesting Amazon SP', this.account.token, type, method, otherParams);
    const sellingPartner = this.client();
    let json, data;
    try {
      json = await sellingPartner.callAPI(otherParams);
    } catch (e) {
      console.error(e);
      if (
        e.message.indexOf('exceeding limit of 17 per 5 minutes') > -1 || // creating report request limit
        (type === 'reports' &&
          method === 'submit' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1)) || // creating report failed because of throttling
        (type === 'finances' &&
          method === 'search' &&
          (e.code === 'RequestThrottled' ||
            e.message === 'Request is throttled' ||
            e.message.indexOf('You exceeded your quota') > -1))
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
      console.log(111111, req.extras);
      pagination = req.extras.length > 0 ? (req.extras[0] as PaginationComplexResponse) : null;
    }
    return new DataResponse(data);
  }

  async userMarketplaces() {
    const marketplacesReq: DataResponse = await this.request('sellers', 'search', {
      operation: 'sellers.getMarketplaceParticipations',
    });
    const marketplacesRes = marketplacesReq.data;

    return subsetFields(
      marketplacesRes.map((m: any) => m.marketplace.id),
      Object.keys(amazonMWSMarketplaces)
    );
  }

  client() {
    const marketplace = this.account.marketplace; // default marketplace

    // @ts-ignore
    return new SellingPartnerAPI({
      region: amazonMWSMarketplaces[marketplace].region,
      refresh_token: 'Mock', // our system refresh tokens, do not want to share this for nothing
      access_token: this.account.token.access_token,
      credentials: {
        SELLING_PARTNER_APP_CLIENT_ID: clientId,
        SELLING_PARTNER_APP_CLIENT_SECRET: 'Mock',
        AWS_ACCESS_KEY_ID: this.aws_access_key_id,
        AWS_SECRET_ACCESS_KEY: this.aws_secret_access_key,
        AWS_SELLING_PARTNER_ROLE: this.aws_selling_partner_role,
      },
      options: {
        auto_request_throttled: false,
      },
      endpoints_versions: {
        reports: '2021-06-30',
      },
    });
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

  async getReportStatus(reportInfo: any) {
    let req: DataResponse;
    try {
      req = await this.request('reports', 'search', {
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
    return req.data;
  }

  async downloadReport(reportStatus: any) {
    const report_document = await this.request('reports', 'search', {
      operation: 'reports.getReportDocument',
      path: {
        reportDocumentId: reportStatus.reportDocumentId,
      },
    });
    const res = await this.client().download(report_document.data, {json: true});
    console.info('done downloading');
    return new DataResponse(res);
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

  async listingsMarketplaceReport(type: string, marketplace_id: string) {
    const req = await this.request('reports', 'submit', {
      operation: 'reports.createReport',
      body: {
        reportType: amazonMWSReportTypeName[type],
        marketplaceIds: [marketplace_id],
      },
    });
    return new AsyncDataResponse(req.data.reportId);
  }

  async listingsReports(type: string, dateRange: DateRange) {
    if (type === 'inventory_events_FBA') {
      return new DataResponse([]); // TODO report is deprecated #3800
    }
    const req = await this.request('reports', 'submit', {
      operation: 'reports.createReport',
      body: {
        reportType: amazonMWSReportTypeName[type],
        dataStartTime: dateRange.start,
        dataEndTime: dateRange.end,
        marketplaceIds: this.account.marketplaces,
      },
    });
    return new AsyncDataResponse(req.data.reportId);
  }
}
