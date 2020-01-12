import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {QuickBooksAccount, QuickBooksOAuthProvider} from './quickbooks.oauth';
import * as md5 from 'md5';
import {toShortISO} from '../../../../shared/utils/date/date';
import * as moment from 'moment-timezone';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {DataResponse} from '../base/data-response/data-response';

type QuickBooksType =
  'account_list'
  | 'profit_loss'
  | 'profit_loss_detail'
  | 'balance'
  | 'a_r_aging_summary'
  | 'cash_flow'
  | 'invoice_list';

interface QuickBooksReportDataConfig extends ReportDataConfig {
  type: QuickBooksType;
}

export class QuickBooksConnector extends DataConnector<QuickBooksAccount, QuickBooksOAuthProvider, QuickBooksReportDataConfig> {
  title = 'QuickBooks';

  mainKey = 'realmID';

  lifetimeReporting: any = {
    account_list: ['date', ['row_id']],
    a_r_aging_summary: ['date', ['row_id']],
    balance: ['date', ['row_id']]
  };

  dataStudioConfigs = [{
    appsScriptId: '1zLgMBHEoM3iHVwstRBjTAngxh05FRmyZ3yHTchu9R5DJPYTucaPCKgLz',
    deploymentId: 'AKfycbxx4bQ0Qjiv4QfowI42fB6dd22CqIUFyohq6GpZyF5lhafOklA9EYgUuKQdipqq_Dg',
    templateId: '1sU3SckJOg_wVAOh10mrOyeVAFUQ2_ne6'
  }];

  reportTypes: QuickBooksType[] = ['account_list', 'profit_loss', 'profit_loss_detail', 'balance', 'a_r_aging_summary', 'cash_flow', 'invoice_list'];

  constructor() {
    super('quickbooks', new QuickBooksOAuthProvider());
  }

  buildDataTotalByDays(res: any, realmId: string, columns?: any, level: any = {}, levelIndex: number = 0, prevName?: string) {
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
            amount: row.Header.ColData[dayIndex].value === '' ? null : row.Header.ColData[dayIndex].value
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
              amount: row.ColData[dayIndex].value === '' ? null : row.ColData[dayIndex].value
            });
          });
        }
      }
    });
    return data;
  }

  buildDataSummary(res: any, type: string, columns?: any, level: any = {}, levelIndex: number = 0) {
    let data: any[] = [];
    let resColumns = columns ? columns : null;
    const rows = res.Rows.Row;
    if (!columns) {
      res.Columns.Column.shift();
      // bad colName in this table
      if (type === 'a_r_aging_summary') {
        resColumns = res.Columns.Column.map((c: any) => (c.ColTitle.replace(/ - /g, '_')).replace(/ /g, '_'));
      } else {
        resColumns = res.Columns.Column.map((c: any) => c.ColTitle);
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
          const name = row.ColData[0].value;

          resColumns.forEach((column: string, index: number) => {
            const colIndex = index + 1;
            datum[column] = row.ColData[colIndex].value === '' ? null : row.ColData[colIndex].value;
          });

          data.push({
            ...level,
            name,
            ...datum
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
        res = await this.provider.request(`v3/company/${realmId}/reports/AccountList`, account.token, 'AccountList', {
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return new DataResponse([]);

        // no id - all row is the key...
        report = this.buildDataSummary(res, config.type).map(datum => {
          datum.detail_type = datum['Detail type'];
          delete datum['Detail type'];
          return {
            date: new Date(),
            row_id: md5(datum.name + realmId),
            ...datum
          }
        });

        return new DataResponse(report);
      case 'profit_loss':
        res = await this.provider.request(`v3/company/${realmId}/reports/ProfitAndLoss`, account.token, 'ProfitAndLoss', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return new DataResponse([]);

        report = this.buildDataTotalByDays(res, realmId);

        return new DataResponse(report);
      case 'balance':
        res = await this.provider.request(`v3/company/${realmId}/reports/BalanceSheet`, account.token, 'BalanceSheet', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return new DataResponse([]);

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
        if ((moment(dateRange.end).diff(moment(dateRange.start), 'days') + 1) > 62) {
          throw new Error('report only two months period');
        }

        const dates = splitDateRange(dateRange, 1).map(d => d.start.toISOString().substr(0, 10));
        report = (await Promise.all(dates.map(async date => {
          res = await this.provider.request(`v3/company/${realmId}/reports/AgedReceivables`, account.token, 'ARAgingSummary', {
            report_date: new Date(date).toISOString().substr(0, 10),
            minorversion: 38
          });

          // empty report case
          if (this.isEmpty(res)) return [];

          return this.buildDataSummary(res, config.type).map(datum => {
            return {
              date: date,
              row_id: md5(datum.name + realmId),
              ...datum
            }
          });
        }))).reduce((a, b) => a.concat(b), []);

        return new DataResponse(report);
      // ProfitAndLossDetail is a summary but by dates. so date range is fine
      case 'profit_loss_detail':
        res = await this.provider.request(`v3/company/${realmId}/reports/ProfitAndLossDetail`, account.token, 'ProfitAndLossDetail', {
          start_date: start,
          end_date: end,
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return new DataResponse([]);

        // no id - all row is the key...
        report = this.buildDataSummary(res, config.type).map(datum => {
          let tryDate;
          try {
            tryDate = new Date(datum.name).toISOString().substr(0, 10);
            delete datum.name;
          } catch (e) { // remove rows that are not actual memo with a date
            return null;
          }

          const Memo_Description = datum['Memo/Description'];
          delete datum['Memo/Description'];
          const transaction_type = datum['Transaction Type'];
          delete datum['Transaction Type'];

          datum.Amount = Number(datum.Amount);
          datum.Balance = Number(datum.Balance);
          return {
            date: tryDate,
            Memo_Description,
            transaction_type,
            ...datum
          }
        }).filter(datum => datum !== null);

        return new DataResponse(report);
      // if 'Cash at beginning of period' required - available in 'Total' report only
      case 'cash_flow':
        res = await this.provider.request(`v3/company/${realmId}/reports/CashFlow`, account.token, 'CashFlow', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return new DataResponse([]);

        report = this.buildDataTotalByDays(res, realmId);

        return new DataResponse(report);
      case 'invoice_list':
        report = await new Promise((resolve, reject) => {
          qbo.findInvoices([
            {field: 'MetaData.CreateTime', value: start, operator: '>='},
            {field: 'MetaData.CreateTime', value: end, operator: '<='},
            {field: 'fetchAll', value: true}
          ], (err: string, response: any) => {
            if (err) {
              console.error(err);
              throw err;
            }
            if (!('Invoice' in response.QueryResponse)) {
              resolve([]);
            } else {
              const qboReport: any[] = response.QueryResponse.Invoice.map((datum: any) => ({
                date: datum.MetaData.CreateTime,
                transaction_type: 'Invoice',
                num: datum.DocNumber, /* invoice_id */
                name: datum.CustomerRef.name,
                memo_description: datum.PrivateNote,
                dueDate: datum.DueDate,
                amount: datum.TotalAmt,
                open_balance: datum.Balance
              }));
              resolve(qboReport);
            }
          });
        });

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }
}
