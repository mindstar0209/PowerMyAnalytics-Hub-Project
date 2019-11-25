import {onCreateAuth} from './background/auth/auth.on-create';
import { onWriteNotification } from './background/notification/notification.on-write';
import {onWriteOrganization} from './background/organization/organization.on-write';
import {organizationsHttp} from './http/organizations';
import {connectorsHttp} from './http/connectors';
import {providersHttp} from './http/providers';
import {connectorsFunctions} from './connectors';


module.exports = {
  auth: {
    onCreate: onCreateAuth
  },
  organization: {
    onWrite: onWriteOrganization
  },
  notification: {
    onWrite: onWriteNotification
  },
  http: {
    organizations: organizationsHttp,
    connectors: connectorsHttp,
    providers: providersHttp,
  },
  connectors: connectorsFunctions
};
