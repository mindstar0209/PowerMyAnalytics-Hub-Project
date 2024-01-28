import {Connector} from './connector';
import {ConnectorConfig} from './config/connector.config';
import {ConfigItem} from '@pma/shared/types/connector';
import {ConnectorReport} from './report/connector.report';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

class PreDummyConnector extends Connector {
  type = 'mock';
  provider = {} as any;
  config = null as any;
  dataStudioConfig = {} as any;
}

describe('Connector', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  describe('init', () => {
    it('connector should copy provider metadata when not specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1}} as any;

        constructor() {
          super(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth, testEnvironment.storage);
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual(connector.provider.metadata);
    });

    it('connector should copy provider color when not specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {} as any;

        constructor() {
          super(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth, testEnvironment.storage);
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual({color: 1});
    });

    it('connector should have own metadata when specified', () => {
      class DummyConnector extends PreDummyConnector {
        provider = {metadata: {color: 1, extra: null}} as any;
        metadata = {color: 2} as any;

        constructor() {
          super(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth, testEnvironment.storage);
          this.init();
        }
      }

      const connector = new DummyConnector();
      expect(connector.metadata).toEqual({color: 2});
    });
  });

  describe('configRequest', () => {
    const configItems: ConfigItem[] = [{type: 'INFO_LIST', name: 'test', displayName: 'Test'}];

    class DummyConnectorConfig extends ConnectorConfig {
      async config(): Promise<ConfigItem[]> {
        return [...configItems];
      }
    }

    let config: ConnectorConfig;

    beforeEach(() => {
      config = new DummyConnectorConfig();
    });

    it('config request should return config as is', async () => {
      class DummyConnector extends PreDummyConnector {
        config = config;
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      const stub = jest.fn();
      jest.spyOn(connector, 'getAccount').mockImplementation(() => null as any);

      await connector.configRequest(null as any, {json: stub} as any);

      expect(stub).toHaveBeenCalledWith(configItems);
    });

    it('config request should return config with dates config', async () => {
      class DummyReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
        dateColumns = ['date1', 'date2'];
      }

      class DummyConnector extends PreDummyConnector {
        config = config;
        reports = [new DummyReport()];
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      const stub = jest.fn();
      jest.spyOn(connector, 'getAccount').mockImplementation(() => null as any);

      await connector.configRequest(null as any, {json: stub} as any);

      const response = stub.mock.calls[0][0];
      expect(response.length).toEqual(configItems.length + 1);
    });
  });
});
