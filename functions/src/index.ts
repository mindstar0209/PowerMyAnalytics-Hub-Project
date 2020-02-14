import {onCreateAuth} from './background/auth/auth.on-create';
import {onWriteNotification} from './background/notification/notification.on-write';
import {onWriteOrganization} from './background/organization/organization.on-write';
import {organizationsHttp} from './http/organizations';
import {connectorsHttp} from './http/connectors';
import {providersHttp} from './http/providers';
import {connectorsFunctions, importerFunctions, taskerFunctions} from './connectors';
import {onWriteAccount} from './background/account/account.on-write';
import {thirdPartyHTTP} from './http/3rd-party/auth';
import {subscriptionService} from './services/subscriptions/zoho.service';
import * as functions from 'firebase-functions';


module.exports = {
  test: functions.https.onRequest((req, res) => {
    console.log({
      start: '2020-01-01',
      end: '2020-10-10'
    });

    console.log({query: req.query});
    console.log(req);
    res.send('');
  }),
  auth: {
    onCreate: onCreateAuth
  },
  organization: {
    onWrite: onWriteOrganization
  },
  account: {
    onWrite: onWriteAccount
  },
  notification: {
    onWrite: onWriteNotification
  },
  http: {
    organizations: organizationsHttp,
    connectors: connectorsHttp,
    providers: providersHttp,
    thirdParty: thirdPartyHTTP
  },
  connectors: connectorsFunctions,
  importer: importerFunctions,
  subscriptions: subscriptionService.exports(),
  tasker: taskerFunctions
};
