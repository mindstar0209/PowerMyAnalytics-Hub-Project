import {onCreateAuth} from './background/auth/auth.on-create';
import {onWriteNotification} from './background/notification/notification.on-write';
import {onWriteOrganization} from './background/organization/organization.on-write';
import {organizationsHttp} from './http/organizations';
import {connectorsHttp} from './http/connectors';
import {providersHttp} from './http/providers';
import {connectorsFunctions, importerFunctions, taskerFunctions} from './connectors';
import {onWriteAccount} from './background/account/account.on-write';


module.exports = {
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
  },
  connectors: connectorsFunctions,
  importer: importerFunctions,
  tasker: taskerFunctions
};
