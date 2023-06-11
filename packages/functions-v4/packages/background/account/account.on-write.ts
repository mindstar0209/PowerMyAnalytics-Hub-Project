import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from './on-write.document';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURL} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  // initialDateRange(connector: Connector): DateRange<string> {
  //   return {
  //     start: toShortISO(new Date(Date.now() - connector.firstCronDays * dayTime)),
  //     end: toShortISO(new Date()),
  //   };
  // }

  async onCreate(): Promise<any> {
    console.log('Account create triggered');

    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = await this.getAccountConnectors(account);

    // TODO add b scheduler backfill endpoint that can backfill config and reports
    // let tasks: InitialTask[] = [];
    await Promise.all(
      connectors.map(async c => {
        if (!c.isV4Migrated) {
          return;
        }

        // tasks.push(c.getConfigTask(account, true));

        if (!c.configMainKey) {
          // // Add account tasks only for accounts with no sub-accounts
          // const defaultDateRange = this.initialDateRange(c);
          //
          // const queries = c.queries(account);
          // tasks = tasks.concat(c.getAccountTasks(account, defaultDateRange, queries, false));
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

        // redirect to v4 connector account update endpoint
        const path = `${functionsURL}connectors-${connector.replace(/_/g, '-')}-http/account-update`;
        const body = {
          before,
          after,
        };
        console.log('redirecting to', path);

        await fetch(path, {
          // headers: {authorization: 'Bearer ' + token.access_token}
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

export const onWriteAccount = functions.firestore
  .document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
    new OnWriteAccount().init(snap, context)
  );
