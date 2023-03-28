import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {QuickBooksAccount, QuickBooksOAuthProvider} from './quickbooks.oauth';
const md5 = require('js-md5');
import {toShortISO} from '../../../../shared/utils/date/date';
const moment = require('moment-timezone');
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {DataResponse} from '../base/data-response/data-response';
import {quickbooksDictionary, quickbooksInvoiceType} from './quickbooks.config';

type QuickBooksType =
  | 'account_list'
  | 'profit_loss'
  | 'profit_loss_detail'
  | 'balance'
  | 'a_r_aging_summary'
  | 'cash_flow'
  | 'invoice_list';

export interface QuickBooksReportDataConfig extends ReportDataConfig {
  type: QuickBooksType;
}

export class QuickBooksConnector extends DataConnector<
  QuickBooksAccount,
  QuickBooksOAuthProvider,
  QuickBooksReportDataConfig
> {
  mainKey = 'realmID';

  lifetimeReporting: any = {
    account_list: ['date', ['row_id']],
    a_r_aging_summary: ['date', ['row_id']],
    balance: ['date', ['row_id']],
  };
  tablesPriority = ['invoice_list'];

  datesConfig = {
    invoice_list: {
      displayName: 'Invoices dates based on',
      options: [
        {label: 'Create Date', value: 'date'},
        {label: 'Invoice Date', value: 'txn_date'},
      ],
    },
  };

  dataStudioConfig = {
    sourceNames: ['QUICKBOOKS_ONLINE'],
    appsScriptId: '1zLgMBHEoM3iHVwstRBjTAngxh05FRmyZ3yHTchu9R5DJPYTucaPCKgLz',
    deploymentId: 'AKfycbxx4bQ0Qjiv4QfowI42fB6dd22CqIUFyohq6GpZyF5lhafOklA9EYgUuKQdipqq_Dg',
    templateId: '5a14462a-1738-4891-9049-20e5fcf44abd',
  };

  reportTypes: QuickBooksType[] = [
    'account_list',
    'profit_loss',
    'profit_loss_detail',
    'balance',
    'a_r_aging_summary',
    'cash_flow',
    'invoice_list',
  ];

  constructor() {
    super('quickbooks', new QuickBooksOAuthProvider());
    this.init();
  }

  buildDataTotalByDays(res: any, realmId: string, columns?: any, level: any = {}, levelIndex = 0, prevName?: string) {
    let data: any[] = [];
    let resColumns = columns ? columns : null;
    const rows = res.Rows.Row;
    // use only date columns
    if (!columns) {
      res.Columns.Column.shift();
      res.Columns.Column.pop();
      resColumns = res.Columns.Column.map((c: any) => c.MetaData[0].Value);
    }
    let dayIndex, name: string, levelName;

    rows.forEach((row: any) => {
      const newLevel: any = {};
      const levelKey = 'level_' + levelIndex;

      // if row is a table
      if ('Header' in row && 'Rows' in row) {
        // name
        levelName = row.Header.ColData[0].value;
        newLevel[levelKey] = levelName;
        name = prevName ? prevName + ' - ' + levelName : levelName;

        resColumns.forEach((column: string, index: number) => {
          dayIndex = index + 1;
          data.push({
            date: column,
            ...level,
            ...newLevel,
            name,
            row_id: md5(name + realmId),
            amount: row.Header.ColData[dayIndex].value === '' ? null : row.Header.ColData[dayIndex].value,
          });
        });

        // recursive call
        const next = this.buildDataTotalByDays(row, realmId, resColumns, {...level, ...newLevel}, levelIndex + 1, name);
        data = data.concat(next);
      } else {
        if (!('Summary' in row)) {
          resColumns.forEach((column: string, index: number) => {
            dayIndex = index + 1;

            // name
            levelName = row.ColData[0].value;
            newLevel[levelKey] = levelName;
            name = prevName ? prevName + ' - ' + levelName : levelName;

            data.push({
              date: column,
              ...level,
              ...newLevel,
              name,
              row_id: md5(name + realmId),
              amount: row.ColData[dayIndex].value === '' ? null : row.ColData[dayIndex].value,
            });
          });
        }
      }
    });
    return data;
  }

  buildDataSummary(res: any, type: string, columns?: any, level: any = {}, levelIndex = 0) {
    let data: any[] = [];
    let resColumns = columns ? columns : null;
    const rows = res.Rows.Row;
    if (!columns) {
      res.Columns.Column.shift();
      // bad colName in this table
      if (type === 'a_r_aging_summary') {
        // TODO we may just use static array of the fields names instead of translation
        resColumns = res.Columns.Column.map((c: any) => c.ColTitle);
        if (resColumns.indexOf('Current') < 0) {
          // translate
          resColumns = resColumns.map((c: string) => quickbooksDictionary[c] || c);
        }
        resColumns = resColumns.map((c: any) => c.replace(/ - /g, '_').replace(/ /g, '_'));
      } else {
        resColumns = res.Columns.Column.map((c: any) => c.MetaData.find((meta: any) => meta.Name === 'ColKey').Value);
      }
    }

    rows.forEach((row: any) => {
      const newLevel: any = {};
      const datum: any = {};
      const levelKey = 'level_' + levelIndex;

      // if row is a table
      if ('Header' in row && 'Rows' in row) {
        // name
        newLevel[levelKey] = row.Header.ColData[0].value;

        // recursive call
        const next = this.buildDataSummary(row, type, resColumns, {...level, ...newLevel}, levelIndex + 1);
        data = data.concat(next);
      } else {
        if (!('Summary' in row)) {
          // name
          const firstCol = row.ColData[0].value;

          resColumns.forEach((column: string, index: number) => {
            const colIndex = index + 1;
            datum[column] = row.ColData[colIndex].value === '' ? null : row.ColData[colIndex].value;
          });

          data.push({
            ...level,
            firstCol,
            ...datum,
          });
        }
      }

      // table with regular rows and rows that are tables
      if (!('Header' in row) && 'Rows' in row && Object.keys(row.Rows).length > 0) {
        const inRow = this.buildDataSummary(row, type, resColumns, level, levelIndex);
        data = data.concat(inRow);
      }
    });
    return data;
  }

  buildDataInvoiceLines(lines: any[], invoiceDimensions: any, TotalAmount: number, TotalBalance: number): any[] {
    return lines
      .map((line: any) => {
        const lineAmount = line.Amount || 0;
        const rate = lineAmount / TotalAmount;

        switch (line.DetailType) {
          case 'SalesItemLineDetail':
            const itemDimensions = line['SalesItemLineDetail'];
            return {
              ...invoiceDimensions,
              line_num: line.LineNum, // invoice_line_id
              description: line.Description,

              item: itemDimensions.ItemRef ? itemDimensions.ItemRef.name || itemDimensions.ItemRef.value : undefined, // product name
              qty: itemDimensions.Qty, // product quantity
              rate: itemDimensions.UnitPrice, // product unit price

              amount: lineAmount,
              open_balance: TotalBalance * rate,
            };
          case 'GroupLineDetail':
            return this.buildDataInvoiceLines(
              line['GroupLineDetail'].Line,
              invoiceDimensions,
              TotalAmount,
              TotalBalance
            ); // recursive call
          case 'DescriptionOnly':
            return {
              ...invoiceDimensions,
              line_num: line.LineNum, // invoice_line_id
              description: line.Description,

              amount: lineAmount,
              open_balance: TotalBalance * rate,
            };
          case 'DiscountLineDetail':
            return {
              ...invoiceDimensions,
              description: 'discount',

              amount: -lineAmount,
            };
          default:
            return null;
        }
      })
      .filter(Boolean)
      .reduce((a: any[], b: any[]) => a.concat(b), []);
  }

  buildDataInvoices(res: any[], type: string) {
    return res
      .map((datum: any) => {
        const invoiceDimensions = {
          date: datum.MetaData.CreateTime,
          txn_date: datum.TxnDate,
          txn_type: type,
          doc_num: datum.DocNumber /* invoice_id */,
          name: datum.CustomerRef ? datum.CustomerRef.name : null, // #2005
          memo: datum.PrivateNote,
          dueDate: datum.DueDate,
        };

        const TotalAmount = datum.TotalAmt; // invoice total amount
        const TotalBalance = datum.Balance; // invoice open balance

        const lines = [];
        if (datum.TxnTaxDetail) {
          // add tax details
          lines.push({
            ...invoiceDimensions,
            description: 'tax',
            amount: datum.TxnTaxDetail.TotalTax,
          });
        }

        return lines.concat(this.buildDataInvoiceLines(datum.Line, invoiceDimensions, TotalAmount, TotalBalance));
      })
      .reduce((a: any[], b: any[]) => a.concat(b), []);
  }

  isEmpty(res: any) {
    return res.Header.Option.find((a: any) => a.Name === 'NoReportData').Value === 'true';
  }

  async reportData(account: QuickBooksAccount, dateRange: DateRange, config: QuickBooksReportDataConfig) {
    const realmId = account.id;

    const qbo = this.provider.newQuickBooksNode(account);

    const start = toShortISO(dateRange.start);
    const end = toShortISO(dateRange.end);

    let res: any, report: any[];
    switch (config.type) {
      // lifetime
      case 'account_list':
        res = await this.provider.request(`v3/company/${realmId}/reports/AccountList`, account.token, 'AccountList');

        // empty report case
        if (this.isEmpty(res)) {
          return new DataResponse([]);
        }

        // no id - all row is the key...
        report = this.buildDataSummary(res, config.type).map(datum => {
          datum.date = new Date();

          datum.name = datum.firstCol;
          delete datum.firstCol;

          datum.row_id = md5(datum.name + realmId);

          return datum;
        });

        return new DataResponse(report);
      case 'profit_loss':
        res = await this.provider.request(
          `v3/company/${realmId}/reports/ProfitAndLoss`,
          account.token,
          'ProfitAndLoss',
          {
            start_date: start,
            end_date: end,
            summarize_column_by: 'Days',
          }
        );

        // empty report case
        if (this.isEmpty(res)) {
          return new DataResponse([]);
        }

        report = this.buildDataTotalByDays(res, realmId);

        return new DataResponse(report);
      case 'balance':
        res = await this.provider.request(`v3/company/${realmId}/reports/BalanceSheet`, account.token, 'BalanceSheet', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
        });

        // empty report case
        if (this.isEmpty(res)) {
          return new DataResponse([]);
        }

        report = this.buildDataTotalByDays(res, realmId).map(r => {
          // balance and profit&loss have the same columns
          r.balance = r.amount;
          delete r.amount;
          return r;
        });

        return new DataResponse(report);
      // timeTravel
      case 'a_r_aging_summary':
        // report one day OR enumm period that referenced for today, so we send request per day
        // 2 months only - because of Throttled at 100 requests per minute
        if (moment(dateRange.end).diff(moment(dateRange.start), 'days') + 1 > 62) {
          throw new Error('report only two months period');
        }

        const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
        report = (
          await Promise.all(
            dates.map(async date => {
              res = await this.provider.request(
                `v3/company/${realmId}/reports/AgedReceivables`,
                account.token,
                'ARAgingSummary',
                {
                  report_date: new Date(date).toISOString().substr(0, 10),
                }
              );

              // empty report case
              if (this.isEmpty(res)) {
                return [];
              }

              return this.buildDataSummary(res, config.type).map(datum => {
                datum.date = new Date();

                datum.name = datum.firstCol;
                delete datum.firstCol;

                datum.row_id = md5(datum.name + realmId);

                return datum;
              });
            })
          )
        ).reduce((a, b) => a.concat(b), []);

        return new DataResponse(report);
      // ProfitAndLossDetail is a summary but by dates. so date range is fine
      case 'profit_loss_detail':
        res = await this.provider.request(
          `v3/company/${realmId}/reports/ProfitAndLossDetail`,
          account.token,
          'ProfitAndLossDetail',
          {
            start_date: start,
            end_date: end,
          }
        );

        // empty report case
        if (this.isEmpty(res)) {
          return new DataResponse([]);
        }

        // no id - all row is the key...
        report = this.buildDataSummary(res, config.type)
          .map(datum => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(datum.firstCol)) {
              // in some cases it is not a date
              return null;
            }

            datum.date = datum.firstCol;
            delete datum.firstCol;

            // different amount/balance field depend on the company settings (MultiCurrency, NonTracking)
            datum.Amount = Number(
              datum.subt_nat_amount ||
                datum.subt_nat_home_amount ||
                datum.subt_nat_amount_nt ||
                datum.subt_nat_home_amount_nt
            );
            datum.Balance = Number(
              datum.rbal_nat_amount ||
                datum.rbal_nat_home_amount ||
                datum.rbal_nat_amount_nt ||
                datum.rbal_nat_home_amount_nt
            );
            delete datum.subt_nat_amount;
            delete datum.subt_nat_home_amount;
            delete datum.subt_nat_amount_nt;
            delete datum.subt_nat_home_amount_nt;
            delete datum.rbal_nat_amount;
            delete datum.rbal_nat_home_amount;
            delete datum.rbal_nat_amount_nt;
            delete datum.rbal_nat_home_amount_nt;

            return datum;
          })
          .filter(Boolean);

        return new DataResponse(report);
      // if 'Cash at beginning of period' required - available in 'Total' report only
      case 'cash_flow':
        res = await this.provider.request(`v3/company/${realmId}/reports/CashFlow`, account.token, 'CashFlow', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
        });

        // empty report case
        if (this.isEmpty(res)) {
          return new DataResponse([]);
        }

        report = this.buildDataTotalByDays(res, realmId);

        return new DataResponse(report);
      case 'invoice_list':
        report = await Promise.all(
          ['Invoice', 'SalesReceipt'].map(async type => {
            return await new Promise((resolve, reject) => {
              qbo[quickbooksInvoiceType[type]](
                [
                  {field: 'MetaData.CreateTime', value: start, operator: '>='},
                  {field: 'MetaData.CreateTime', value: end, operator: '<='},
                  {field: 'fetchAll', value: true},
                ],
                (err: string, response: any) => {
                  if (err) {
                    console.error(err);
                    throw err;
                  }
                  if (!(type in response.QueryResponse)) {
                    resolve([]);
                  } else {
                    const qboReport: any[] = this.buildDataInvoices(response.QueryResponse[type], type);
                    resolve(qboReport);
                  }
                }
              );
            });
          })
        );

        return new DataResponse(report.reduce((a: any[], b: any[]) => a.concat(b), []));
      default:
        throw new Error('Must supply type');
    }
  }
}
