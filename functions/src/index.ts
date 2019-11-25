import {onCreateAuth} from './background/auth/auth.on-create';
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
  http: {
    organizations: organizationsHttp,
    connectors: connectorsHttp,
    providers: providersHttp,
  },
  connectors: connectorsFunctions
};
