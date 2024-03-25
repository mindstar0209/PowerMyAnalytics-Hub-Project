import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {fixKeysName} from '../../../../shared/utils/fix-keys-name/fix-keys-name';
import {WalmartAccount, WalmartOAuthProvider} from './walmart.oauth';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {AsyncDataResponse, DataResponse, PaginationComplexResponse} from '../base/data-response/data-response';
import {ConfigItem} from '../../../../shared/types/connector';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {walmartAsyncReportType, walmartOrderStatuses} from './walmart.config';
import {ServerError} from '../../utils/errors/errors';
import {RemoteUnZipper} from '../../utils/remote-zip/remote-zip';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {accountsService} from '../../services';

type WalmartType = 'inventory' | 'inventory_performance' | 'orders' | 'returns' | 'recon';

export interface WalmartReportDataConfig extends ReportDataConfig {
  type: WalmartType;
  page?: string;
  filter?: 'SellerFulfilled' | 'WFSFulfilled' | '3PLFulfilled'; // https://github.com/Power-My-Analytics/issues/issues/1269#issuecomment-838291537
}

export class WalmartConnector extends DataConnector<WalmartAccount, WalmartOAuthProvider, WalmartReportDataConfig> {
  lifetimeReporting: any = {
    inventory: [this.dateColumn, ['SKU']],
    inventory_performance: [this.dateColumn, ['SKU'], true],
  };

  noOverride = new Set<WalmartType>(['orders']); // do not delete by date range, replace by key. for updated entities.
  dateRangeExclusive = new Set<WalmartType>(['orders']);
  dontFetch = new Set<WalmartType>(['recon']);

  tablesPriority = ['orders'];

  tablesJoin = {
    orders: {
      returns: {
        keys: ['purchaseOrderId', 'lineNumber'],
      },
    },
  };

  dataStudioConfig = {
    appsScriptId: '1ydk9VUDs2AeY6q7_k_Qh6TV5b4vwrTsZmG5tZsLJ2KwyrDIy81sR4Irn',
    deploymentId: 'AKfycbysbK_RSLcWOtdHsMMJ-diAZg3noFgSOGqjHe0PeW59aNwjjRi19jUhB7joxkRH54wC',
    templateId: 'dc55ddb6-6ebc-4a56-8f08-1d6292f5ff34',
  };

  reportTypes: WalmartType[] = ['inventory', 'inventory_performance', 'orders', 'returns', 'recon'];

  constructor() {
    super('walmart', new WalmartOAuthProvider());
    this.init();
  }

  async accountConfig(account: WalmartAccount): Promise<ConfigItem[]> {
    const shipNodesReq = await this.provider.request(
      '/v3/settings/shipping/shipnodes',
      account.token,
      'shipNodes',
      'GET'
    );
    const shipNode = shipNodesReq.data[0].shipNode; // TODO: add shipNodes selection to the account
    await accountsService.update(this.provider.id(account), {shipNode});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: walmartOrderStatuses.map(s => ({label: s, value: s})),
      },
    ];
  }

  buildDataOrders(res: any): any[] {
    const report: any[] = [];

    if (res.list) {
      // if got orders
      const orders = res.list.elements.order;

      orders.forEach((order: any) => {
        order.orderLines.orderLine.forEach((orderLine: any) => {
          const charges: Dictionary = {};
          orderLine.charges.charge.forEach((charge: any) => {
            charges[charge.chargeName] = {
              chargeAmount: charge.chargeAmount,
              tax: charge.tax,
            };
          });

          const status = orderLine.orderLineStatuses.orderLineStatus[0];
          const trackingInfo: any = {};
          if (status.trackingInfo) {
            trackingInfo.shipDateTime = new Date(status.trackingInfo.shipDateTime);
            trackingInfo.trackingNumber = status.trackingInfo.trackingNumber;
            trackingInfo.trackingURL = status.trackingInfo.trackingURL;
          }
          const fulfillment: any = {};
          if (orderLine.fulfillment.pickUpDateTime) {
            fulfillment.pickUpDateTime = new Date(orderLine.fulfillment.pickUpDateTime);
            fulfillment.pickUpBy = orderLine.fulfillment.pickUpBy;
          }

          report.push({
            date: new Date(order.orderDate),
            purchaseOrderId: order.purchaseOrderId,
            customerOrderId: order.customerOrderId,
            shipping_phone: order.shippingInfo.phone,
            shipping_estimatedDeliveryDate: new Date(order.shippingInfo.estimatedDeliveryDate),
            shipping_estimatedShipDate: new Date(order.shippingInfo.estimatedShipDate),
            postal: order.shippingInfo.postalAddress,
            lineNumber: orderLine.lineNumber,
            item: orderLine.item,
            quantity: orderLine.orderLineQuantity.amount,
            charges,
            status: status.status,
            trackingInfo,
            ...fulfillment,
          });
        });
      });
    }

    return report;
  }

  buildDataReturns(res: any): any[] {
    const returns = res.returnOrders;
    const report: any[] = [];

    returns.forEach((ret: any) => {
      ret.returnOrderLines.forEach((orderLine: any) => {
        const chargeTotals = orderLine.chargeTotals.find((charge: any) => charge.name === 'lineTotal').value;
        // find relevant return's label
        const labelsArray =
          ret.returnLineGroups.find((group: any) =>
            group.returnLines.find((lineNum: any) => lineNum.returnOrderLineNumber === orderLine.returnOrderLineNumber)
          ) ?? [];
        const labels = labelsArray.length ? labelsArray.returnLines : [];
        const label = labels.length > 0 ? labels[0].labelImageURL : undefined;

        report.push({
          date: ret.returnOrderDate,
          returnOrderId: ret.returnOrderId,
          customerOrderId: ret.customerOrderId,
          returnByDate: ret.returnByDate,
          refundMode: ret.refundMode,
          returnReason: orderLine.returnReason,
          purchaseOrderId: orderLine.purchaseOrderId,
          lineNumber: orderLine.salesOrderLineNumber,
          item: orderLine.item,
          chargeTotals,
          label,
          cancellableQty: orderLine.cancellableQty,
          returnExpectedFlag: orderLine.returnExpectedFlag,
          isFastReplacement: orderLine.isFastReplacement,
          isKeepIt: orderLine.isKeepIt,
          refundedQty: orderLine.refundedQty,
          rechargeableQty: orderLine.rechargeableQty,
          refundChannel: orderLine.refundChannel,
          status: orderLine.status,
        });
      });
    });

    return report;
  }

  // MM/DD/YYYY
  buildWalmartDay(date: string) {
    const elements = date.split('/');
    return `${elements[2]}-${elements[0]}-${elements[1]}`;
  }

  // mmDDyyyy
  buildWalmartReconDay(date: string) {
    return `${date.substr(4, 4)}-${date.substr(0, 2)}-${date.substr(2, 2)}`;
  }

  async asyncReportStatus(account: WalmartAccount, dateRange: DateRange, config: any, reportInfo: any) {
    const req = reportInfo.requests;

    if (req.length === 0) {
      return new DataResponse([]);
    } else {
      const updatedReport = req[0]; // most updated report

      if (updatedReport.requestStatus === 'READY') {
        return updatedReport;
      }
      if (updatedReport.requestStatus === 'INPROGRESS' || updatedReport.requestStatus === 'RECEIVED') {
        return false;
      }
      if (updatedReport.requestStatus === 'ERROR') {
        throw new Error('report status - ERROR');
      }

      throw new ServerError(`Explore report status - ${updatedReport.requestStatus}`);
    }
  }

  async asyncReportData(
    account: WalmartAccount,
    dateRange: DateRange,
    config: WalmartReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    const reqDownloadLink = await this.provider.request('/v3/reports/downloadReport', account.token, '', 'GET', {
      requestId: reportStatus.requestId,
    });
    const downloadLink = reqDownloadLink.data.downloadURL;

    const res = await this.downloadReport(downloadLink);

    switch (config.type) {
      case 'inventory':
        return new DataResponse(await this.buildInventory(res, account));
      case 'inventory_performance':
        return new DataResponse(this.buildInventoryPerformance(res));
      default:
        return new DataResponse([]);
    }
  }

  async downloadReport(downloadUrl: string) {
    const fileContent: string = (await new RemoteUnZipper(downloadUrl, 'zip').load()) as string;
    return new DataResponse(CSV2JSON(fileContent));
  }

  async buildInventory(data: DataResponse, account: WalmartAccount) {
    // issue #4446
    // https://developer.walmart.com/api/us/mp/inventory#operation/getMultiNodeInventoryForAllSkuAndAllShipNodes
    const inventory_count = await this.provider.request('/v3/inventories', account.token, 'inventory', 'GET', {
      limit: 50,
      shipNode: account.shipNode,
    });

    // Map SKU and shipNode to their respective amounts for quick lookup
    const amountsMap: {[key: string]: number} = {};
    inventory_count.data.elements.inventories.forEach((inventory: any) => {
      inventory.nodes.forEach((node: any) => {
        amountsMap[`${inventory.sku}_${node.shipNode}`] = node.inputQty.amount; // we have inputQty and availToSellQty may need to change to availToSellQty
      });
    });

    const res = data.data.filter((item: any) => item['SKU']);

    return res.map((item: any) => {
      const fixed = fixKeysName(item);
      const sku = item['SKU'];
      const shipNode = account.shipNode;
      const amountKey = `${sku}_${shipNode}`;

      fixed.date = new Date();
      fixed.OFFER_START_DATE = this.buildWalmartDay(fixed.Offer_Start_Date);
      fixed.OFFER_END_DATE = this.buildWalmartDay(fixed.Offer_End_Date);
      fixed.ITEM_CREATION_DATE = this.buildWalmartDay(fixed.Item_Creation_Date);
      fixed.ITEM_LAST_UPDATED = this.buildWalmartDay(fixed.Item_Last_Updated);
      fixed.PRIMARY_CAT_PATH = fixed.Primary_Category_Path;
      fixed.INVENTORY_COUNT = amountsMap[amountKey] || 0;
      delete fixed.Offer_Start_Date;
      delete fixed.Offer_End_Date;
      delete fixed.Item_Creation_Date;
      delete fixed.Item_Last_Updated;
      delete fixed.Primary_Category_Path;

      return fixed;
    });
  }

  buildInventoryPerformance(data: any) {
    const res = data.data.filter((item: any) => item['Product Name'] !== '');

    return res.map((item: any) => {
      const fixed = fixKeysName(item);

      fixed.date = new Date();
      fixed.SKU = fixed.SKU_ID;
      delete fixed.SKU_ID;
      ['Item_Conversion_Rate', 'GMV_Comp_rate'].forEach(key => (fixed[key] = Number(fixed[key]) / 100));

      return fixed;
    });
  }

  async reportData(
    account: WalmartAccount,
    dateRange: DateRange,
    config: WalmartReportDataConfig
  ): Promise<DataResponse> {
    // no live report live requests because it crash Walmart servers, beside of recon report
    if (config.fields && config.type !== 'recon') {
      return new DataResponse([]);
    }

    let start = toShortISO(dateRange.start);
    let end = toShortISO(dateRange.end);
    const today = new Date();

    let req: DataResponse, res: any[] | any, report: any[], path: string, otherParams: any;
    switch (config.type) {
      case 'inventory':
      case 'inventory_performance':
        const reportType = walmartAsyncReportType[config.type];
        // https://developer.walmart.com/api/us/mp/onrequestreports#operation/getRequestsStatus
        const asyncReq = await this.provider.asyncRequest(
          `/v3/reports/reportRequests?reportType=${reportType}&limit=1`,
          account.token
        );

        if (asyncReq.totalCount === 0) {
          return new DataResponse([]);
        }

        return new AsyncDataResponse(asyncReq);
      case 'orders':
        // orders can fetch only 180 days back from today
        const earliest = new Date(today.getTime() - 179 * dayTime);
        if (dateRange.start < earliest) {
          dateRange.start = earliest;
        }

        if (dateRange.start > dateRange.end) {
          return new DataResponse([]);
        }
        start = toShortISO(new Date(dateRange.start));
        end = toShortISO(new Date(dateRange.end));

        path = config.page ? '/v3/orders' + config.page : '/v3/orders';
        otherParams = config.page
          ? {}
          : {
              createdStartDate: start,
              createdEndDate: end,
              shipNodeType: config.filter,
              limit: 200,
            };
        req = await this.provider.request(path, account.token, 'orders', 'GET', otherParams, Boolean(config.page));
        res = req.data;
        report = this.buildDataOrders(res);

        return new DataResponse(report, req.extras, account.timezone);
      case 'returns':
        path = config.page ? '/v3/returns' + config.page : '/v3/returns';
        otherParams = config.page
          ? {}
          : {
              returnCreationStartDate: start,
              returnCreationEndDate: end,
              limit: 200,
            };
        req = await this.provider.request(path, account.token, 'returns', 'GET', otherParams, Boolean(config.page));
        res = req.data;
        report = this.buildDataReturns(res);

        return new DataResponse(report, req.extras, account.timezone);
      case 'recon':
        // https://developer.walmart.com/api/us/mp/reports#operation/getReconReport
        if (!config.page) {
          // get available report
          const availableApReportDatesReq = await this.provider.request(
            '/v3/report/reconreport/availableReconFiles',
            account.token,
            'recon',
            'GET'
          );
          const availableApReportDates: string[] = availableApReportDatesReq.data.availableApReportDates;

          // fetch available dates reports via pagination
          const extras = availableApReportDates
            .map(d => this.buildWalmartReconDay(d))
            .filter(d => d >= start && d <= end)
            .map(d => new PaginationComplexResponse(d.substr(5, 2) + d.substr(8, 2) + d.substr(0, 4))); // mmDDyyyy

          return new DataResponse([{date: start}, {date: end}], extras);
        } else {
          // get report by date
          req = await this.provider.request('/v3/report/reconreport/reconFile', account.token, 'report', 'GET', {
            reportDate: config.page,
          });
          res = req.data;

          report = res.map((item: any) => {
            // for future join make keys as orders
            item.customerOrderId = item['Walmart.com Order #'];
            item.purchaseOrderId = item['Walmart.com PO #'];
            item.lineNumber = item['Walmart.com P.O. Line #'];
            delete item['Walmart.com Order #'];
            delete item['Walmart.com PO #'];
            delete item['Walmart.com P.O. Line #'];

            const fixed = fixKeysName(item);

            fixed.Transaction_Date_Time = this.buildWalmartDay(fixed.Transaction_Date_Time);
            fixed.date = this.buildWalmartReconDay(config.page as string); // report date (this way you will get all report rows in data studio)

            return fixed;
          });

          return new DataResponse(report);
        }
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: WalmartAccount) {
    const tasks = super.queries(account);
    tasks.orders = [
      {[this.mainKey]: account.id, filter: 'SellerFulfilled'},
      {[this.mainKey]: account.id, filter: 'WFSFulfilled'},
      {[this.mainKey]: account.id, filter: '3PLFulfilled'},
    ];

    return tasks;
  }

  reportTypeFilter(type: WalmartType, config: any): ReportFilter | null {
    // config could be an array (Sheets) or a string (DS)
    const status = Array.isArray(config.status) ? config.status.join(',') : config.status;
    if (!status) {
      return null;
    }

    const orderTypeFilter: ReportFilter = {
      conditionGroups: [
        {
          includeExclude: 'include',
          conditions: [
            {
              field: 'status',
              operator: 'in',
              value: status.split(','),
            },
          ],
        },
      ],
    };

    switch (type) {
      case 'orders':
        return orderTypeFilter;
    }

    return null;
  }
}
