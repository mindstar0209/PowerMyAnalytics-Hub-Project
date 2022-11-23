import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {__PROVIDER_NAME__Account} from '../../../__PROVIDER_TYPE__.account';

export class __CONNECTOR_NAME__ConnectorConfig extends ConnectorConfig {
  __CONFIG_MAIN_KEYS__;

  async config(account: __PROVIDER_NAME__Account) {
    // TODO: Add config
    __CONFIG_FUNCTION__;
  }

  __GET_CONFIG_NAME_FUNCTION__;
}
