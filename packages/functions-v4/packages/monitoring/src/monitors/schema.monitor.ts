import {Job, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {Monitor} from './base.monitor';
import fetch from 'node-fetch';
import {v4 as uuid} from 'uuid';
import {functionsURL} from '@pma-functions/core/src/constants';
import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {detailedDiff} from 'deep-object-diff';
import {WebClient} from '@slack/web-api';
import {toShortISO} from '@pma/shared/utils/date/date';
import {File} from '@google-cloud/storage/build/src/file';
import {Bucket} from '@google-cloud/storage';

type Change = {title: string; value: any};

export class SchemaMonitor extends Monitor {
  types = ['schema'];

  constructor(private bucket: Bucket) {
    super();
  }

  async getConnectorSchema(type: string): Promise<Schema> {
    const response = await fetch(`${functionsURL}connectors-${type.replace(/_/g, '-')}-schema`);
    return response.json();
  }

  composeChanges(connectorType: string, changes: Change[]): string {
    let message = `Changes to *${connectorType}*\n`;
    for (const change of changes) {
      message += (`*${change.title}*\n` + `${JSON.stringify(change.value)}\n`).replace(/\n/g, '\n>');
    }
    return message;
  }

  async alertChanges(message: string): Promise<void> {
    // TODO find a different place for the key
    const slackToken = 'xoxb-730236437828-3839971604979-DVZ6k4LUALEytnGoQmHE3uPL';
    const slackClient = new WebClient(slackToken);

    try {
      const result = await slackClient.chat.postMessage({
        text: message,
        channel: 'schema_monitor',
      });
      console.log('Slack post result:', result);
    } catch (error) {
      console.log('Slack post error:', error);
    }
  }

  *changes(oldSchema: SchemaItem[], newSchema: SchemaItem[]): Generator<Change> {
    const oldFields = new Set(oldSchema.map(({name}) => name));
    const newFields = new Set(newSchema.map(({name}) => name));
    const modifiedFields = new Set([...oldFields].filter(field => newFields.has(field)));

    // Removed fields
    for (const f of oldSchema) {
      if (!newFields.has(f.name)) {
        yield {title: 'Field removed', value: f};
      }
    }

    // Added fields
    for (const f of newSchema) {
      if (!oldFields.has(f.name)) {
        yield {title: 'Field added', value: f};
      }
    }

    // Modified fields
    for (const fName of modifiedFields) {
      const oldField = oldSchema.find(f => f.name === fName) as SchemaItem;
      const newField = newSchema.find(f => f.name === fName) as SchemaItem;
      const diff = detailedDiff(oldField, newField) as {added: any; deleted: any; updated: any};
      if (Object.keys(diff.added).length === 0) {
        delete diff.added;
      }
      if (Object.keys(diff.deleted).length === 0) {
        delete diff.deleted;
      }
      if (Object.keys(diff.updated).length === 0) {
        delete diff.updated;
      }
      if (Object.keys(diff).length > 0) {
        yield {title: `Field modified: ${fName}`, value: diff};
      }
    }
  }

  async monitor(task: Task): Promise<Task[]> {
    const {connectorType} = task.query as {connectorType: string};

    const file = this.bucket.file(`schema/${connectorType}.json`);
    const currentSchema = await this.getConnectorSchema(connectorType);

    try {
      const [previousSchemaBuffer] = await file.download();
      const previousSchema = JSON.parse(previousSchemaBuffer.toString());

      // Compare and alert if there are changes
      const changes = Array.from(this.changes(previousSchema, currentSchema));
      if (changes.length > 0) {
        const message = this.composeChanges(connectorType, changes);
        await this.alertChanges(message);
      }
    } catch (e) {
      console.log('No previous schema found');
    }

    await this.saveSchemaToStorage(file, currentSchema);

    // Save the schema for historic purposes
    const fileDate = toShortISO(new Date());
    const fileHistoric = this.bucket.file(`schema/${connectorType}/snapshot-${fileDate}.json`);
    await this.saveSchemaToStorage(fileHistoric, currentSchema);

    return [];
  }

  async saveSchemaToStorage(file: File, schema: SchemaItem[]) {
    await file.save(JSON.stringify(schema));
  }

  async listConnectors(): Promise<{type: string; apiType: string; logoName: string}[]> {
    const response = await fetch(`${functionsURL}http-connectors`);
    return response.json();
  }

  async periodicJobs(minute: number): Promise<Job[]> {
    const connectors = await this.listConnectors();
    const minuteConnectors = connectors
      .filter(({logoName}) => !logoName.includes('third_party')) // TODO: this is a hack, we should have a better way to mark third-party connectors
      .filter(({type, apiType}) => type === apiType)
      .filter((doc, i) => i % 60 === minute);

    return minuteConnectors.map(({type}) => {
      return {
        type: 'schema',
        tracker: `schema/${uuid()}`,
        query: {connectorType: type},
      };
    });
  }
}
