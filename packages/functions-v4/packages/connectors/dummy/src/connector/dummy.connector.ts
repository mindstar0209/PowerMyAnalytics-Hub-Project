import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {DummyConnectorConfig} from './config/dummy.config';
import * as express from 'express';
import * as httpErrors from 'http-errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorReporter} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DummyData} from '../data/data';
import fetch from 'node-fetch';
import {SchemaItem} from '@pma/shared/types/connector';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {Storage} from '@google-cloud/storage';

export class DummyConnector extends Connector {
  type = 'dummy';

  provider = null as any;
  metadata = new Metadata(this.type, 'Dummy Data', new MetadataColor('black', 'white'));

  config = new DummyConnectorConfig();

  reports = [];
  dataStudioConfig = {appsScriptId: '', deploymentId: ''};

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
  }

  // Dummy account has nothing on it
  async getAccount(res: express.Response): Promise<any> {
    return {};
  }

  async getSchema({connector, seed, magnitude}: Dictionary, isCache = true): Promise<SchemaItem[]> {
    if (seed && isNaN(seed)) {
      throw new httpErrors.BadRequest('Dummy seed must be a number.');
    }

    if (magnitude && isNaN(magnitude)) {
      throw new httpErrors.BadRequest('Dummy magnitude must be a number.');
    }

    const cId = connector.replace(/_/g, '-');
    const urlCache = isCache ? '' : '?nocache=1';
    const url = `https://us-central1-power-my-analytics.cloudfunctions.net/connectors-${cId}-schema` + urlCache;
    const req = await fetch(url);
    return req.json() as Promise<SchemaItem[]>;
  }

  async reportRequest(req: express.Request, res: express.Response) {
    const config = this.reqConfig(req);
    if (!('connector' in config)) {
      throw new httpErrors.BadRequest('Request config query must include "connector"');
    }

    const isCache = req.query.nocache ? false : true;
    const schema = await this.getSchema(config, isCache);
    const params = ConnectorReporter.reportRequestParams(req, res, config);

    const relevantSchema = schema.filter(({name}) => params.fields.has(name));

    const dataSourceLogo = config.dataSourceLogo ? 'providers/' + config.dataSourceLogo : undefined;

    const seed = config.seed ?? Math.floor(Date.now() / 10000); // New seed every 10 seconds
    const data = new DummyData(seed, config.magnitude, dataSourceLogo).data(relevantSchema, params.dateRange);

    res.send({data, schema: relevantSchema});
  }
}
