import {ConnectorUsage, Organization, OrganizationAccountUsage, OrganizationModel} from '../../types/organization';
import {isEqual} from 'lodash';

export function getAllAccountUsageOld(organization: Organization): ConnectorUsage[] {
  // Get all account usage from older organization property 'connections.usage'
  const connections: ConnectorUsage[] = [];

  // Ensure connections property is a Map
  let connectionsMap = organization.connections;
  if (!(organization.connections instanceof Map)) {
    connectionsMap = new Map(Object.entries(organization.connections));
  }

  connectionsMap.forEach((connection, accountId) => {
    Object.entries(connection.usage).forEach(([connector, usage]) => {
      Object.entries(usage).forEach(([k, date]) => {
        connections.push({
          accountId,
          account: connection.data,
          provider: connection.type,
          connector,
          lastUsed: new Date(date),
          usageKey: k,
          usageName:
            connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null,
          usageIsActive: true, // Assume usage is active
        });
      });
    });
  });

  return connections;
}

export function getLastUsedAccountUsage(organization: Organization): Date {
  // get the latest date a connector was used from organization.usage.date.
  const usageDates: Date[] = [];
  const junk = [];

  for (const [accountId, accountUsage] of mappify(organization.usage).entries()) {
    for (const [connector, connectorUsage] of mappify(accountUsage).entries()) {
      for (const [subAccountId, subAccountUsage] of mappify(connectorUsage).entries()) {
        usageDates.push(new Date(subAccountUsage.date));
        junk.push({accountId, connector, subAccountId});
      }
    }
  }

  return new Date(Math.max(...usageDates.map(d => d.getTime())));
}
export function getAllAccountUsage(organization: Organization): ConnectorUsage[] {
  // Get all account usage from newer organization property 'usage' (introduced November 2021)
  const connectorUsage: ConnectorUsage[] = [];

  // Ensure connections property is a Map
  for (const [accountId, connection] of mappify(organization.connections).entries()) {
    const accountUsageByConnector = getAccountUsage(organization, accountId);

    for (const [connector, accountUsage] of mappify(accountUsageByConnector).entries()) {
      for (const [subAccountId, subAccountUsage] of mappify(accountUsage).entries()) {
        connectorUsage.push({
          accountId,
          account: connection.data,
          provider: connection.type,
          connector,
          lastUsed: new Date(subAccountUsage.date),
          usageKey: subAccountId,
          usageName: subAccountUsage.name,
          usageIsActive: subAccountUsage.isActive,
        });
      }
    }
  }

  return connectorUsage;
}

function mappify(obj: any | Map<any, any>) {
  if (obj instanceof Map) {
    return obj;
  }
  return new Map(Object.entries(obj));
}

function getAccountUsage(
  organization: Organization,
  accountIdSearch: string
): Map<string, Map<string, OrganizationAccountUsage>> {
  // Get account usage by connector
  // Because the new account usage is organized by connector type, it is necessary to search all connectors (of a provider) to find a specfic account
  const accountUsageSearch: Map<string, Map<string, OrganizationAccountUsage>> = new Map<
    string,
    Map<string, OrganizationAccountUsage>
  >();

  if (organization.usage) {
    for (const [connector, accounts] of mappify(organization.usage).entries()) {
      // Search the connector if its name begins with the account provider name
      const provider = accountIdSearch.split('-')[0];

      if (connector.indexOf(provider) > -1) {
        for (const [accountId, accountUsage] of mappify(accounts).entries()) {
          if (accountId === accountIdSearch) {
            accountUsageSearch.set(connector, accountUsage);
          }
        }
      }
    }
  }

  return accountUsageSearch;
}

export function isUsageEqual(prev: OrganizationModel, curr: OrganizationModel) {
  // Determine whether usage has changed

  // Compare connections (because not all connections have usage to compare)
  const prevConnections: string[] = [];
  const currentConnections: string[] = [];

  prev.connections.forEach((connection, accountId) => {
    prevConnections.push(accountId);
  });

  curr.connections.forEach((connection, accountId) => {
    currentConnections.push(accountId);
  });

  // Also compare connection usage, ignoring usage dates
  const usageArrayBuild = (usageObj: Map<string, Map<string, Map<string, OrganizationAccountUsage>>>) => {
    const usageArray: string[] = [];

    Object.entries(usageObj).forEach(
      ([connector, accounts]: [string, Map<string, Map<string, OrganizationAccountUsage>>]) => {
        Object.entries(accounts).forEach(
          ([accountId, subAccounts]: [string, Map<string, OrganizationAccountUsage>]) => {
            Object.entries(subAccounts).forEach(
              ([subAccountId, subAccountUsage]: [string, OrganizationAccountUsage]) => {
                usageArray.push([connector, accountId, subAccountId, subAccountUsage.isActive.toString()].join(','));
              }
            );
          }
        );
      }
    );

    return usageArray;
  };

  const prevUsage = usageArrayBuild(prev.usage);
  const currUsage = usageArrayBuild(curr.usage);

  const connectionsIsEqual = prev && prev.id === curr.id && isEqual(prevConnections.sort(), currentConnections.sort());
  const connectionUsageIsEqual = prev && prev.id === curr.id && isEqual(prevUsage.sort(), currUsage.sort());
  // console.log('Connections equal:', connectionsIsEqual, prevConnections, currentConnections);
  // console.log('Usage equal:', connectionUsageIsEqual, prevUsage, currUsage);

  return prev && prev.id === curr.id && connectionsIsEqual && connectionUsageIsEqual;
}
