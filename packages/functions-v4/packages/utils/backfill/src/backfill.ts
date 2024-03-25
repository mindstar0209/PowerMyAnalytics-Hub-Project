import {accountsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {UserRole} from '@pma/shared/types/user';
import {functionsURL} from '@pma-functions/core/src/constants';

async function backfill(connector: string, _path: string, params: any, headers: any, body: any) {
  const path = `${_path}connectors-${connector.replace(/_/g, '-')}-scheduler-http/backfill?${new URLSearchParams(
    params
  )}`;

  console.log('redirecting to', path, headers, body);

  await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function internalRoutingBackfill(accountId: string, connector: string, body: any) {
  // figure out the account organization and uid for the routing middlewares
  const accountOrgs = await accountsService.listAccountOrganizations(accountId, true);
  if (!accountOrgs?.length) {
    return; // do not backfill accounts that are not attached to an active organization
  }

  // get organization and organization user
  const orgSnapshot = await accountOrgs[0].get();
  const organizationId = orgSnapshot.id;

  const organizationUsers = orgSnapshot.get('users') as Dictionary<UserRole>;
  const uid = Object.keys(organizationUsers)[0];

  const params = {
    accountId,
    organizationId,
  };

  const headers = {
    authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`,
    uid,
  };

  await backfill(connector, functionsURL, params, headers, body);
}
