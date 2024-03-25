import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from './on-write.document';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURL} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';
import {accountsService} from '@pma-functions/core/src/services';
import {internalRoutingBackfill} from '@pma-functions/utils-backfill/src/backfill';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  logConnectorType(type: string) {
    console.log(`Connector: ${type}`);
  }

  logUnsupportedConnector(type: string) {
    console.log(`Connector ${type} is not migrated, will not create v4 jobs`);
  }

  async onCreate(): Promise<any> {
    console.log('Account create triggered');

    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;
    const accountId = accountsService.id(account);

    const connectors = await this.getAccountConnectors(account);
    await Promise.all(
      connectors.map(async connector => {
        this.logConnectorType(connector.type);

        if (!connector.isV4Migrated) {
          this.logUnsupportedConnector(connector.type);
          return;
        }

        // Backfill account config
        const body = {
          usageKey: 'config',
        };
        await internalRoutingBackfill(accountId, connector.type, body);

        // Backfill account reports only for accounts with no sub-accounts
        if (!connector.subAccountKey) {
          const body = {
            usageKey: 'all',
          };
          await internalRoutingBackfill(accountId, connector.type, body);
        }
      })
    );
  }

  async onUpdate(): Promise<any> {
    console.log('Account update triggered');

    const before: ProviderAccountDocument = this.snapshot.before.data() as ProviderAccountDocument;
    const after: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const accountId = accountsService.id(after);

    const connectors = await this.getAccountConnectors(after);
    await Promise.all(
      connectors.map(async connector => {
        this.logConnectorType(connector.type);

        if (!connector.isV4Migrated) {
          this.logUnsupportedConnector(connector.type);
          return;
        }

        const body = {
          usageKey: 'all',
          before,
          after,
        };
        await internalRoutingBackfill(accountId, connector.type, body);
      })
    );
  }

  // TODO Migrate from v3 when done with connectors migration
  // async onDelete()
  // async onUpdateOrganizations()
  // async onPublicMetadataChange()
  // async onTokenValidityChange()

  private async getAccountConnectors(account: ProviderAccountDocument) {
    // TODO for now it call v3 http-connectors endpoint, change when done with connectors migration
    const ConnectorsListReq = await fetch(`${functionsURL}http-connectors`);
    const ConnectorsList: any[] = await ConnectorsListReq.json();

    const connectors = ConnectorsList.filter(p => p.provider === account.type);
    if (connectors.length === 0) {
      throw new httpErrors.InternalServerError(`Missing connectors with provider for account type '${account.type}'`);
    }
    return connectors;
  }
}

export const onWriteAccount = functions
  .runWith({secrets: ['INTERNAL_ROUTING_KEY']})
  .firestore.document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
    new OnWriteAccount().init(snap, context)
  );
