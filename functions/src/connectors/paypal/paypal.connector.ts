import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {PayPalAccount, PayPalOAuthProvider} from './paypal.oauth';
import {toShortISO} from '../../../../shared/utils/date/date';

type PayPalType = 'balance' | 'transactions';

export interface PayPalReportDataConfig extends ReportDataConfig {
  type: PayPalType;
}

export class PayPalConnector extends DataConnector<PayPalAccount, PayPalOAuthProvider, PayPalReportDataConfig> {
  // TODO make balance lifetime again after fix the account_id DB issue (- or .)
  // lifetimeReporting: any = {
  //   balance: ['date', [this.mainKey]]
  // };
  dateRangeExclusive = new Set<PayPalType>(['transactions']);

  dataStudioConfig = {
    appsScriptId: '1ATvO4J7LpoNZS5qkMj3RW53lrOQ9l3IZNHzCXGAmNxaFyt2ORomkrv6-',
    deploymentId: 'AKfycbybDBmmNrMq255ykeU8GNuuoczvNA5RnnWvtbSMFdTPpYBb7yrusoEs',
    templateId: '1n9Iy_Dp76UaaZ4NvI9V6FwCbHEo3UySy'
  };

  reportTypes: PayPalType[] = ['balance', 'transactions'];

  constructor() {
    super('paypal', new PayPalOAuthProvider());
  }

  buildDataTransactionDetails(t: any, details: any) {
    const salesTax = Number(details.SALESTAX) ? details.SALESTAX : 0;
    const shippingAmount = Number(details.SHIPAMOUNT) ? details.SHIPAMOUNT : 0;
    const handlingAmount = Number(details.SHIPHANDLEAMOUNT) ? details.SHIPHANDLEAMOUNT : 0;
    const insuranceAmount = Number(details.INSURANCEAMOUNT) ? details.INSURANCEAMOUNT : 0;

    // TODO maybe the formula is wrong (have only shippingAmount data)
    const denominator = Number(details.AMT) - (salesTax + shippingAmount + handlingAmount + insuranceAmount);
    let ratio;

    const dimensions: any = {
      order_date: details.ORDERTIME,
      toEmailAddress: details.RECEIVEREMAIL,
      addressStatus: details.ADDRESSSTATUS,
      receipt_ID: details.RECEIPTID,
      invoice_number: details.INVNUM ? details.INVNUM : null,
      subject: details.SUBJECT ? details.SUBJECT : null,
      note: details.NOTE ? details.NOTE : null
    };

    if (details.SHIPTONAME) { // if have shipping address
      dimensions.shipToName = details.SHIPTONAME;
      dimensions.shipToStreet = details.SHIPTOSTREET;
      dimensions.shipToCity = details.SHIPTOCITY;
      dimensions.shipToState = details.SHIPTOSTATE;
      dimensions.shipToCountryCode = details.SHIPTOCOUNTRYCODE;
      dimensions.shipToCountryName = details.SHIPTOCOUNTRYNAME;
      dimensions.shipToZip = details.SHIPTOZIP;
    }

    const items = [];
    let counter = 0;

    while (details['L_AMT' + counter]) {
      ratio = details['L_AMT' + counter] / denominator;
      items.push({
        ...t,
        ...dimensions,
        name: details['L_NAME' + counter],
        number: details['L_NUMBER' + counter],
        quantity: details['L_QTY' + counter],
        item_amount: details['L_AMT' + counter],

        amount: ratio * t.amount,
        fee_amount: ratio * t.fee_amount,
        net_amount: ratio * t.net_amount,
        salesTax: ratio * salesTax,
        shippingAmount: ratio * shippingAmount,
        handlingAmount: ratio * handlingAmount,
        insuranceAmount: ratio * insuranceAmount,
      });

      counter++;
    }

    return items;
  }

  async reportData(account: PayPalAccount, dateRange: DateRange, config: PayPalReportDataConfig): Promise<DataResponse> {
    const today = new Date();

    const start = toShortISO(dateRange.start) + 'T00:00:00Z';
    const end = toShortISO(dateRange.end) + 'T00:00:00Z';

    let req, res, report: any[];
    switch (config.type) {
      case 'balance': // lifetime
        req = await this.provider.request('GetBalance', account.token, 'balance');
        res = req.data as any;
        report = [{
          date: today,
          balance: res.L_AMT0
        }];

        return new DataResponse(report);
      case 'transactions':
        req = await this.provider.request('TransactionSearch', account.token, 'transactions', {
          StartDate: start,
          EndDate: end
        });
        res = req.data;
        report = await Promise.all(res.map(async (t: any) => {
          if (t.type === 'Payment' || t.type === 'Refund') {
            const details = await this.provider.request('GetTransactionDetails', account.token, 'transactionDetails', {
              TransactionID: t.transaction_ID
            });
            return this.buildDataTransactionDetails(t, details.data);
          } else return [t];
        }));

        return new DataResponse(report.reduce((a: any[], b: any[]) => a.concat(b), []));
      default:
        throw new Error('Must supply type');
    }
  }
}
