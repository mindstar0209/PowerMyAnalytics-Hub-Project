import {Connector} from './connector';
import {ConnectorConfig} from './config/connector.config';
import {ConfigItem} from '@pma/shared/types/connector';
import {ConnectorReport} from './report/connector.report';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import express from 'express';
import compression from 'compression';
import request from 'supertest';
import * as core from 'express-serve-static-core';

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

  describe('reports', () => {
    it('regular report should get empty children array', async () => {
      class DummyReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
        dateColumns = ['date1'];
      }

      class DummyConnector extends PreDummyConnector {
        reports = [new DummyReport()];
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      expect(connector.getChildren(connector.reports[0]).length).toEqual(0);
    });

    it('parent report should get children array content', async () => {
      class DummyParentReport extends ConnectorReport {
        type = 'testParent';
        title = 'Test Parent';
        dateColumns = ['date1'];
      }

      class DummyReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
        dateColumns = ['date1'];
        parent = new DummyParentReport();
      }

      class DummyConnector extends PreDummyConnector {
        reports = [new DummyParentReport(), new DummyReport()];
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      expect(connector.getChildren(connector.reports[0]).length).toBeGreaterThan(0);
    });

    it('regular report should return isParent false', async () => {
      class DummyReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
        dateColumns = ['date1'];
      }

      class DummyConnector extends PreDummyConnector {
        reports = [new DummyReport()];
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      expect(connector.isParent(connector.reports[0])).toBeFalsy();
    });

    it('parent report should return isParent true', async () => {
      class DummyParentReport extends ConnectorReport {
        type = 'testParent';
        title = 'Test Parent';
        dateColumns = ['date1'];
      }

      class DummyReport extends ConnectorReport {
        type = 'test';
        title = 'Test';
        dateColumns = ['date1'];
        parent = new DummyParentReport();
      }

      class DummyConnector extends PreDummyConnector {
        reports = [new DummyParentReport(), new DummyReport()];
      }

      const connector = new DummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );

      expect(connector.isParent(connector.reports[0])).toBeTruthy();
    });
  });
});

describe('Compression Middleware Test', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let app: core.Express;
  let responseSize = 0;

  beforeAll(() => {
    app = express();

    async function sendRequest(req: express.Request, res: express.Response) {
      async function* generateLargeData() {
        const oneKBData = JSON.stringify('[Online Store,3763074629795,20220527]');
        const startChunk = JSON.stringify({data: []}).slice(0, -2);
        yield startChunk;
        responseSize += startChunk.length;

        let isPrev = false;
        for (let i = 0; i < 5000; i++) {
          const chunk = (isPrev ? ',' : '') + oneKBData;
          yield chunk;
          responseSize += chunk.length;
          isPrev = true;
        }

        const endChunk = ']}';
        yield endChunk;
        responseSize += endChunk.length;
      }

      res.setHeader('Content-Type', 'application/json');
      const connector = new PreDummyConnector(
        testEnvironment.database,
        testEnvironment.firestore,
        testEnvironment.auth,
        testEnvironment.storage
      );
      try {
        await connector.sendAsyncGenerator(res, generateLargeData());
      } catch (e) {
        console.error(e);
      }
    }

    app.get('/test', [compression({memLevel: 6})], sendRequest.bind(this));
  });

  it('should compress responses', async () => {
    const response = await request(app).get('/test');

    expect(response.headers['content-encoding']).toEqual('gzip');
    expect(response.status).toBe(200);
    expect(response.text.length).toBe(responseSize);

    // Ensure that the MaxListenersExceededWarning did not occur
  });
});
