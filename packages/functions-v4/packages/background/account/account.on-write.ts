import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from './on-write.document';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURL} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  async onCreate(): Promise<any> {
    console.log('Account create triggered');

    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = await this.getAccountConnectors(account);

    await Promise.all(
      connectors.map(async connector => {
        if (!connector.isV4Migrated) {
          return;
        }

        // Backfill account config
        const path = `${functionsURL}connectors-${connector.replace(/_/g, '-')}-scheduler-http/backfill`;
        const body = {
          usageKey: 'config',
        };
        console.log('redirecting to', path);

        await fetch(path, {
          headers: {authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`},
          method: 'POST',
          body: JSON.stringify(body),
        });

        // Backfill account reports only for accounts with no sub-accounts
        if (!connector.subAccountKey) {
          // redirect to v4 connector scheduler backfill endpoint
          const path = `${functionsURL}connectors-${connector.replace(/_/g, '-')}-scheduler-http/backfill`;
          const body = {
            usageKey: 'all',
          };
          console.log('redirecting to', path);

          await fetch(path, {
            headers: {authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`},
            method: 'POST',
            body: JSON.stringify(body),
          });
        }
      })
    );
  }

  async onUpdate(): Promise<any> {
    console.log('Account update triggered');

    const before: ProviderAccountDocument = this.snapshot.before.data() as ProviderAccountDocument;
    const after: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = await this.getAccountConnectors(after);

    await Promise.all(
      connectors.map(async connector => {
        if (!connector.isV4Migrated) {
          return;
        }

        // redirect to v4 connector scheduler backfill endpoint
        const path = `${functionsURL}connectors-${connector.replace(/_/g, '-')}-scheduler-http/backfill`;
        const body = {
          usageKey: 'all',
          before,
          after,
        };
        console.log('redirecting to', path);

        await fetch(path, {
          headers: {authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`},
          method: 'POST',
          body: JSON.stringify(body),
        });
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
