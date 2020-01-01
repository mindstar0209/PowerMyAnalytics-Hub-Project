import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {toShortISO} from '../../../../shared/utils/date/date';
import {fixKeysName} from '../../utils/fix-keys-name/fix-keys-name';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {DataResponse} from '../base/data-response/data-response';
import {PerfectAudienceAccount, PerfectAudienceOAuthProvider} from './perfectaudience.oauth';

type PerfectaudienceType = 'campaigns' | 'ads' | 'ad_data';
const perfectaudienceTypes: PerfectaudienceType[] = ['campaigns', 'ads', 'ad_data'];

interface PerfectAudienceReportDataConfig extends ReportDataConfig {
  type: PerfectaudienceType;
  site_id: string;
}

export interface PerfectAudienceSite {
  id: string;
  name: string;
  url: string;
}

export class PerfectAudienceConnector extends DataConnector<PerfectAudienceAccount, PerfectAudienceOAuthProvider, PerfectAudienceReportDataConfig> {
  configMainKey = 'site_id';

  lifetimeReporting: any = {
    campaigns: ['date', ['campaign_nid']],
    ads: ['date', ['ad_nid']]
  };

  dateRangeInvariant = new Set(['ad_data']);

  tablesPriority: PerfectaudienceType[] = ['campaigns', 'ads', 'ad_data'];
  tablesJoin =  {
    ads: {
      ad_data: {
        keys: ['ad_id'],
      }
    }
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_campaign_name'],
    // adwordsCampaignID: ['campaign_campaign_id'],
    // adwordsCriteriaID: ['ad_id'],
    adContent: ['utm_content'],
    adDestinationUrl: ['click_url'],
    adCost: ['costs'],
    adClicks: ['clicks'],
    impressions: ['impressions']
  };

  appsScriptIds = ['1GmrfAh_MDjbzqIiOS1Cttww1MNjiJ87md7yfgCVYPwroKpZz5NAhLPSP'];
  dataStudioDeployment = 'AKfycbyTbmUgMCEiMbj1LQ66tP6k8xcLjgefxLowATuQzMoSjWhv2f5gLmhEujyxbPU9AyPm';

  constructor() {
    super('perfectaudience', new PerfectAudienceOAuthProvider());
  }

  buildDataOrders(res: any): any[] {
    const report: any[] = [];

    if (res.list) { // if got orders
      const orders = res.list.elements.order;

      orders.forEach((order: any) => {
        order.orderLines.orderLine.forEach((orderLine: any) => {

          const charges: Dictionary = {};
          orderLine.charges.charge.forEach((charge: any) => {
            charges[charge.chargeName] = {
              chargeAmount: charge.chargeAmount,
              tax: charge.tax
            }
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
            ...fulfillment
          });
        });
      })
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
        const label = ret.returnLineGroups.find((group: any) => (group.returnLines.find((lineNum: any) => lineNum.returnOrderLineNumber === orderLine.returnOrderLineNumber))).labels[0].labelImageURL;

        report.push({
          date: ret.returnOrderDate,
          returnOrderId: ret.returnOrderId,
          customerOrderId: ret.customerOrderId,
          returnByDate: ret.returnByDate,
          refundMode: ret.refundMode,
          returnReason: orderLine.returnReason,
          purchaseOrderId: orderLine.purchaseOrderId,
          lineNumber: orderLine.salesOrderLineNumber,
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
    const elements = date.split(' ')[1].split('/').map(e => e.length === 1 ? `0${e}` : e);
    return `${elements[2]}-${elements[0]}-${elements[1]}`;
  }


  async reportData(account: WalmartAccount, dateRange: DateRange, config: WalmartReportDataConfig): Promise<DataResponse> {
    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);
    const today = new Date();

    let res;
    switch (config.type) {
      case 'inventory':
        res = (await this.provider.request('/v3/getReport', account.token, 'report', 'GET', undefined, {
          type: 'item'
        })).filter((item: any) => item['PARTNER ID']);

        const builtData = res.map((item: any) => {
          const fixed = fixKeysName(item);

          fixed.date = today;
          fixed.OFFER_START_DATE = this.buildWalmartDay(fixed.OFFER_START_DATE);
          fixed.OFFER_END_DATE = this.buildWalmartDay(fixed.OFFER_END_DATE);
          fixed.ITEM_CREATION_DATE = this.buildWalmartDay(fixed.ITEM_CREATION_DATE);
          fixed.ITEM_LAST_UPDATED = this.buildWalmartDay(fixed.ITEM_LAST_UPDATED);

          return fixed;
        });

        return new DataResponse(builtData);
      case 'orders':
        res = await this.provider.request('/v3/orders', account.token, 'orders', 'GET', undefined, {
          createdStartDate: start,
          createdEndDate: end,
          limit: 200
        });

        return new DataResponse(this.buildDataOrders(res));
      case 'returns':
        res = await this.provider.request('/v3/returns', account.token, 'returns', 'GET', undefined, {
          returnCreationStartDate: start,
          returnCreationEndDate: end,
          limit: 200
        });
        return new DataResponse(this.buildDataReturns(res));

      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: PerfectAudienceAccount): Promise<Dictionary<any[]>> {
    const sites = account.sites || [];

    const configs = sites.map(a => ({sites_id: a.id}));

    const tasks: Dictionary<Omit<PerfectAudienceReportDataConfig, keyof ReportDataConfig>[]> = {};
    perfectaudienceTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
