import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {queryString} from '../helpers/query-string';
import {dateRangeToDateArray} from '../helpers/date-array/date-range-to-date-array';
import * as md5 from 'md5';
import * as QuickBooksNode from 'node-quickbooks';
import * as util from 'util';
export class QuickBooks extends OAuthConnector {

  buildDataTotalByDays(res, realmId, columns = null, level = {}, levelIndex = 0, prevName = null) {
    let data = [];
    let resColumns = columns ? columns : null;
    const rows = res.Rows.Row;
    // use only date columns
    if (!columns) {
      res.Columns.Column.shift();
      res.Columns.Column.pop();
      resColumns = res.Columns.Column.map(c => c.MetaData[0].Value);
    }
    let dayIndex, name, levelName;

    rows.forEach(row => {
      const newLevel = {};
      const levelKey = 'level_' + levelIndex;

      // if row is a table
      if ('Header' in row && 'Rows' in row) {
        // name
        levelName = row.Header.ColData[0].value;
        newLevel[levelKey] = levelName;
        name = prevName ? prevName + ' - ' + levelName : levelName;

        resColumns.forEach((column, index) => {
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
          resColumns.forEach((column, index) => {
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

  buildDataSummary(res, type, columns = null, level = {}, levelIndex = 0) {
    let data = [];
    let resColumns = columns ? columns : null;
    const rows = res.Rows.Row;
    if (!columns) {
      res.Columns.Column.shift();
      // bad colName in this table
      if (type === 'a_r_aging_summary') {
        resColumns = res.Columns.Column.map(c => (c.ColTitle.replace(/ - /g, '_')).replace(/ /g, '_'));
      } else {
        resColumns = res.Columns.Column.map(c => c.ColTitle);
      }
    }

    rows.forEach(row => {
      const newLevel = {};
      const datum = {};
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

          resColumns.forEach((column, index) => {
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


  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: {
                   type: 'account_list' | 'profit_loss' | 'profit_loss_detail' | 'balance' | 'a_r_aging_summary' | 'cash_flow' | 'invoice_list',
                   fields?: string[]
                 }): Promise<any[]> {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token.access_token;
    const realmId = this.id(profile);

    const qbo = new QuickBooksNode(
      this.conf.client_id, /* app key*/
      this.conf.client_secret, /* app secret*/
      accessToken, /* oAuth access token */
      false, /* no token secret for oAuth 2.0 */
      realmId,
      false, /* use a sandbox account */
      false, /* turn debugging on */
      38, /* minor version */
      '2.0', /* oauth version */
      token.token.refresh_token /* refresh token */);

    const start = new Date(dateRange.start).toISOString().substr(0, 10);
    const end = new Date(dateRange.end).toISOString().substr(0, 10);

    let res;
    switch (config.type) {
      // lifetime
      case 'account_list':
        res = await this.request(`v3/company/${realmId}/reports/AccountList`, accessToken, 'AccountList', {
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return [];

        // no id - all row is the key...
        return this.buildDataSummary(res, config.type).map(datum => {
          datum.detail_type = datum['Detail type'];
          delete datum['Detail type'];
          return {
            date: new Date(),
            row_id: md5(datum.name + realmId),
            ...datum
          }
        });

      case 'profit_loss':
        res = await this.request(`v3/company/${realmId}/reports/ProfitAndLoss`, accessToken, 'ProfitAndLoss', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return [];

        return this.buildDataTotalByDays(res, realmId);

      case 'balance':
        res = await this.request(`v3/company/${realmId}/reports/BalanceSheet`, accessToken, 'BalanceSheet', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return [];

        return this.buildDataTotalByDays(res, realmId).map(r => {
          // balance and profit&loss have the same columns
          r.balance = r.amount;
          delete r.amount;
          return r;
        });

      // timeTravel
      case 'a_r_aging_summary':
        // report one day OR enumm period that referenced for today, so we send request per day
        // 2 months only - because of Throttled at 100 requests per minute
        if (Math.round((dateRange.end - dateRange.start) / (1000 * 60 * 60 * 24)) > 62) {
          throw new Error('report only two months period');
        }

        const dates = dateRangeToDateArray(dateRange.start, dateRange.end);
        return (await Promise.all(dates.map(async date => {
          res = await this.request(`v3/company/${realmId}/reports/AgedReceivables`, accessToken, 'ARAgingSummary', {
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

      // ProfitAndLossDetail is a summary but by dates. so date range is fine
      case 'profit_loss_detail':
        res = await this.request(`v3/company/${realmId}/reports/ProfitAndLossDetail`, accessToken, 'ProfitAndLossDetail', {
          start_date: start,
          end_date: end,
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return [];

        // no id - all row is the key...
        return this.buildDataSummary(res, config.type).map(datum => {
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

      // if 'Cash at beginning of period' required - available in 'Total' report only
      case 'cash_flow':
        res = await this.request(`v3/company/${realmId}/reports/CashFlow`, accessToken, 'CashFlow', {
          start_date: start,
          end_date: end,
          summarize_column_by: 'Days',
          minorversion: 38
        });

        // empty report case
        if (this.isEmpty(res)) return [];

        return this.buildDataTotalByDays(res, realmId);

      case 'invoice_list':
        return new Promise((resolve, reject) => {
          qbo.findInvoices([
            {field: 'MetaData.CreateTime', value: start, operator: '>='},
            {field: 'MetaData.CreateTime', value: end, operator: '<='},
            {field: 'fetchAll', value: true}
          ], (err, response) => {
            if (err) {
              console.error(err);
              throw err;
            }
            if (!('Invoice' in response.QueryResponse)) {
              resolve([]);
            } else {
              const report = response.QueryResponse.Invoice.map(datum => ({
                date: datum.MetaData.CreateTime,
                transaction_type: 'Invoice',
                num: datum.DocNumber, /* invoice_id */
                name: datum.CustomerRef.name,
                memo_description: datum.PrivateNote,
                dueDate: datum.DueDate,
                amount: datum.TotalAmt,
                open_balance: datum.Balance
              }));
              resolve(report);
            }
          });
        });

      default:
        throw new Error('Must supply type');
    }
  }
}
