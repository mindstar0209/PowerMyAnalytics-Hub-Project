export const DUMMY_ACCOUNT_ID = 'DUMMY_ACCOUNT_ID';
const DUMMY_FUNCTION_NAME = 'connectors-dummy-http';

export function getEndpointSuffix(
  endpoint: 'config' | 'schema' | 'report',
  connectorType: string,
  accountId: string
): string {
  const url =
    accountId === DUMMY_ACCOUNT_ID
      ? `${DUMMY_FUNCTION_NAME}/${endpoint}`
      : `connectors-${connectorType.replace('_', '-')}-${endpoint}`;
  // console.log('getConnectorUrl', url);
  return url;
}
