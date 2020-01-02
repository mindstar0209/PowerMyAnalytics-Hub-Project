import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {queryString} from '../helpers/query-string';
import {AuthorizationError} from '../helpers/errors';
import {OAUTH_TYPES} from '../helpers/authTypes';
import * as crypto from 'crypto';
import {CSV2JSON} from '../helpers/csv-parser';
import moment = require('moment');

const shareasaleTypes = ['transactions', 'balance', 'progress'];

export class ShareASale extends OAuthConnector {

  appsScriptIds = ['1XpTNLArdTiLY_qM7G5e2Sus7hFstJZRk6D0OUsFYPSRvdkRyGpbVF4A-'];

  timeTravel = {
    balance: ['date', ['account_id']]
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    // source: ['utm_source'],
    // medium: ['utm_medium'],
    // campaign: ['utm_campaign', 'campaign_name'],
    // adContent: ['utm_content', 'adgroup_name'],
    // adwordsCampaignID: ['campaign_eid'],
    // adwordsCriteriaID: ['ad_eid'],
    // adDestinationUrl: ['destination_url'],
    adCost: ['ga_cost'],
    adClicks: ['Clicks'],
    // impressions: ['impressions']
  };

  apiURL: string = 'https://api.shareasale.com/w.cfm';

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: { type: 'transactions' | 'balance' | 'progress', fields?: string[] }) {
    console.info('liveData', userKey, accountId, dateRange, config);

    // only tasker requests are allowed. only 200 reports per month
    if (config.fields) {
      return [];
    }

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token;

    const startArray = new Date(dateRange.start).toISOString().substr(0, 10).split('-');
    const endArray = new Date(dateRange.end).toISOString().substr(0, 10).split('-');

    const start = `${startArray[1]}/${startArray[2]}/${startArray[0]}`;
    const end = `${endArray[1]}/${endArray[2]}/${endArray[0]}`;

    let res;
    switch (config.type) {
      case 'transactions':
        res = await this.request(accessToken, {
          action: 'transactiondetail',
          version: 2.9,
          dateStart: start,
          dateEnd: end,
          merchantId: accessToken.merchantId,
          token: accessToken.token,
          format: 'csv'
        });

        return res.map(datum => {
          datum.date = datum.dateoftrans;
          delete datum.dateoftrans;
          delete datum.transdate;

          return datum;
        });
      case 'balance':
        res = await this.request(accessToken, {
          action: 'balance',
          version: 2.9,
          merchantId: accessToken.merchantId,
          token: accessToken.token
        });

        res[0].date = new Date();
        return res;

      case 'progress':
        const numOfDays = moment(new Date(end)).diff(moment(new Date(start)), 'days');

        res = await this.request(accessToken, {
          action: 'weeklyprogress',
          version: 2.9,
          dateStart: end,
          lengthofreport: numOfDays,
          merchantId: accessToken.merchantId,
          token: accessToken.token,
          format: 'csv'
        });

        return res.map(datum => {
          const date = datum.RepDate.split('/');
          datum.date = `${date[2]}-${date[0]}-${date[1]}`;
          delete datum.RepDate;

          Object.keys(datum).forEach(key => {
            datum[key] = datum[key]
              .replace(',', '')
              .replace('$', '')
          });

          datum.ga_cost = Number(datum.NetSales) + Number(datum.Commissions); // TODO remove when support calculated fields in GA

          return datum;
        });
      default:
        throw new Error('Must supply type');
    }
  }

  queries(profile: ProfileObj) {
    const configs = [{account_id: this.id(profile)}];

    const reports = {};
    shareasaleTypes.forEach(t => reports[t] = configs);

    return reports;
  }
}
