import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {ConfigItem} from '../helpers/group-configs';
import {GraphQLClient} from 'graphql-request'
import {subsetFields} from '../helpers/subset-fields';
import * as url from 'url';


export class Adroll extends OAuthConnector {
  async schema(req, res) {
    const schema = await super.schema(req, res);

    if (req && req.headers.authorization) {
      const config = JSON.parse(req.query.config);

      const relevantAccountId = config[this.configMainKey];

      console.log('relevantAccountId', relevantAccountId);

      const accounts = await this.getServiceToken(req, res);

      const account = accounts
        .map(([accountId, profile, token]) => profile.advertisables)
        .reduce((a, b) => a.concat(b), [])
        .find(advertisable => advertisable.eid === relevantAccountId);

      if (account) {
        const currency = account.currency;
        console.log('Advertisable Currency', currency);

        schema.forEach(f => {
          if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
            f.semantics.semanticType = `CURRENCY_${currency}`
          }
        });
      }
    }

    return schema;
  }
}
