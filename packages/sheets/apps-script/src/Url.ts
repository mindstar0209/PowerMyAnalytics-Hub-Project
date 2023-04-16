export const DUMMY_ACCOUNT_ID = 'DUMMY_ACCOUNT_ID';
const DUMMY_FUNCTION_NAME = 'connectors-dummy-dummy-http';

export function getConnectorUrlSuffix(
  urlType: 'config' | 'schema' | 'report',
  connectorApiType: string,
  accountId: string
): string {
  const url =
    accountId === DUMMY_ACCOUNT_ID
      ? `${DUMMY_FUNCTION_NAME}/${urlType}`
      : `connectors-${connectorApiType.replace('_', '-')}-${urlType}`;
  // console.log('getConnectorUrl', url);
  return url;
}
