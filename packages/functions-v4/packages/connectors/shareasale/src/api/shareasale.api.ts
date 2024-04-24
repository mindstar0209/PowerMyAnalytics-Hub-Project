import fetch from 'node-fetch';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import * as httpErrors from 'http-errors';
import {ShareASaleAccount} from '../shareasale.account';
import * as crypto from 'crypto';
import {CSV2JSON} from '@pma-functions/shared/src/csv/csv-parser';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';
import moment from 'moment-timezone';
import {SHARE_A_SALE_API_VERSION} from '../constants';

export class ShareASaleAPIClient {
  apiUrl = 'https://api.shareasale.com/w.cfm';

  constructor(private account: ShareASaleAccount) {}

  private async request(action: string, otherParams: any = {}) {
    const params = {
      action,
      ...otherParams,

      version: SHARE_A_SALE_API_VERSION,
      merchantId: this.account.token.merchantId,
      token: this.account.token.token,
    };

    const url = `${this.apiUrl}?${new URLSearchParams(params)}`;
    const token = this.account.token;

    console.info('Requesting ShareASale', url, action, token, otherParams);

    const timestamp = new Date().toUTCString();
    const sig = `${token.token}:${timestamp}:${action}:${token.apiSecret}`;
    const sigHash = crypto.createHash('sha256').update(sig).digest('hex');

    const res = await fetch(url, {
      headers: {
        'x-ShareASale-Date': timestamp,
        'x-ShareASale-Authentication': sigHash,
      },
    });
    const text = await res.text();

    if (text.includes('Error Code')) {
      console.error(text);
      if (text.includes('Invalid Account')) {
        throw new httpErrors.Unauthorized(text);
      }
      if (text.includes('Error Code 4014')) {
        throw new UnrecoverableError('Max Monthly API requests reached');
      }
      throw new Error(text);
    }

    const csv = CSV2JSON(text);

    return new DataResponse(csv);
  }

  async verifyCredentials() {
    // ask dummy request to check credentials
    // bannerList is in *other* bucket of 200 requests per month limit, bucket that we do not use
    await this.request('bannerList', {
      modifiedSince: new Date(),
    });

    return true;
  }

  private formatDate(date: Date) {
    return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
  }

  async balanceReport() {
    return this.request('balance');
  }

  async transactionsReport(start: Date, end: Date) {
    return this.request('transactiondetail', {
      dateStart: this.formatDate(start),
      dateEnd: this.formatDate(end),
      format: 'csv',
    });
  }

  async progressReport(start: Date, end: Date) {
    const numOfDays = moment(end).diff(moment(start), 'days');

    return this.request('weeklyprogress', {
      dateStart: this.formatDate(end),
      lengthofreport: numOfDays,
      format: 'csv',
    });
  }
}
