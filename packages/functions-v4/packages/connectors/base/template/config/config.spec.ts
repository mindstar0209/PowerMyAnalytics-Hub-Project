import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {__PROVIDER_NAME__Account} from '../../../__PROVIDER_TYPE__.account';
import {__CONNECTOR_NAME__ConnectorConfig} from './config';

describe('__CONNECTOR_NAME__ConnectorConfig', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let config: __CONNECTOR_NAME__ConnectorConfig;
  let account: __PROVIDER_NAME__Account;

  beforeEach(() => {
    config = new __CONNECTOR_NAME__ConnectorConfig();
    account = {} as unknown as __PROVIDER_NAME__Account;
  });

  it('should create', () => {
    expect(config).toBeTruthy();
  });
});
