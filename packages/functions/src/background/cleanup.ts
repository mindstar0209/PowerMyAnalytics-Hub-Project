import * as functions from 'firebase-functions';
import {dayTime, monthTime, yearTime} from '../../../shared/utils/date/date';
import {admin, tasksBucket} from '../firebase';
import {emailsService, organizationsService, sql} from '../services';

export class CleanupCron {
  async deleteTasksFiles() {
    const delDate = new Date(Date.now() - 7 * dayTime);
    let startOffset = '';
    while (true) {
      const [files]: any[][] = await tasksBucket.getFiles({
        startOffset: startOffset,
        maxResults: 1000,
        autoPaginate: true,
      });
      if (files.length <= 1) {
        break;
      }
      startOffset = files[files.length - 1].name;
      await Promise.all(files.filter(f => new Date(f.metadata.timeCreated) < delDate).map(f => f.delete().catch()));
      console.log('page done', startOffset, files.length);
    }
  }

  async deleteBrokenUsers() {
    // Deletes users that don't have a firebase document
    const usersSnapshot = await admin.firestore().collection('users').get();
    const users = usersSnapshot.docs;
    const uids = new Set(users.map(user => user.id));

    const organizationIds = new Set(await organizationsService.listAllIds());

    for (const user of users) {
      const {organizations, email} = user.data();
      const existingOrganizations = organizations ? organizations.filter((o: any) => organizationIds.has(o.id)) : [];
      if (existingOrganizations.length === 0) {
        // Delete the user
        if (email) {
          await this.deleteInvitations('email', email);
        }
        console.log('Deleting', user.id);
        await user.ref.delete();
        await admin.auth().deleteUser(user.id);
      } else if (existingOrganizations.length !== organizations.length) {
        // Update the user's organizations
        console.log(
          'Updating',
          user.id,
          existingOrganizations.map((o: any) => o.id)
        );
        await user.ref.update({organizations: existingOrganizations});
      }
    }

    // Delete users from Firebase Auth, that do not exist in Firestore
    let nextPageToken;
    while (true) {
      const listUsersResult: any = await admin.auth().listUsers(1000, nextPageToken);
      for (const user of listUsersResult.users) {
        if (!uids.has(user.uid)) {
          console.log('Deleting', user.toJSON());
          await admin.auth().deleteUser(user.uid);
        }
      }

      if (listUsersResult.pageToken) {
        nextPageToken = listUsersResult.pageToken;
      } else {
        break;
      }
    }
  }

  async deleteUnattachedAccounts() {
    const organizationIds = new Set(await organizationsService.listAllIds());

    const accountsCollection = admin.firestore().collection('accounts');
    const pageLimit = 1000;

    let lastDocument = null;
    while (true) {
      console.log('Getting page');
      let query: any = accountsCollection;
      if (lastDocument) {
        query = query.startAfter(lastDocument);
      }
      const accountDocuments: any = await query.limit(pageLimit).get();

      for (const account of accountDocuments.docs) {
        const {organizations} = account.data();
        const existingOrganizations = organizations ? organizations.filter((o: any) => organizationIds.has(o.id)) : [];
        if (existingOrganizations.length === 0) {
          // Delete the account
          console.log('Deleting', account.id);
          await account.ref.delete();
        } else if (existingOrganizations.length !== organizations.length) {
          // Update the account's organizations
          console.log(
            'Updating',
            account.id,
            existingOrganizations.map((o: any) => o.id)
          );
          await account.ref.update({organizations: existingOrganizations});
        }
      }

      if (accountDocuments.docs.length < pageLimit) {
        break;
      }
      lastDocument = accountDocuments.docs[accountDocuments.docs.length - 1];
    }
  }

  async deleteInvitations(key: string, value: string) {
    const invitationsCollection = admin.firestore().collection('invitations');
    const invitations = await invitationsCollection.where(key, '==', value).get();
    for (const doc of invitations.docs) {
      await doc.ref.delete();
    }
  }
  async deleteOldOrganizationExports(orgId: string) {
    const exportsCollection = await admin.firestore().collection('exports').get();
    try {
      for (const exportSnapshot of exportsCollection.docs) {
        if (exportSnapshot.data().organization.id === orgId) {
          await exportSnapshot.ref.delete();
        }
      }
    } catch (e) {
      console.error(e);
    }
  }
  async deleteOldOrganizations() {
    const trashCollection = admin.firestore().collection('trash');
    const organizations = await admin.firestore().collection('organizations').get();

    const now = new Date();

    let organizationsCounter = 0;
    let organizationsDeleteCounter = 0;

    for (const organizationSnapshot of organizations.docs) {
      organizationsCounter++;
      const organization = organizationSnapshot.data();
      const {billing, createdAt} = organization;

      if (!billing.nextBilling.date && !['live', 'trial', 'paused'].includes(billing.status)) {
        const lastBilling = billing.lastBilling.date?.toDate() || createdAt.toDate();
        let gracePeriod = 3 * monthTime;
        if (billing.planCode?.includes('YRLY')) {
          gracePeriod += yearTime;
        }
        const graceDate = new Date(lastBilling.getTime() + gracePeriod);
        if (graceDate < now) {
          console.log('Deleting', organizationSnapshot.id);
          await this.deleteInvitations('organizationId', organizationSnapshot.id);
          await this.deleteOldOrganizationExports(organizationSnapshot.id);
          organization.trashedAt = new Date();
          await trashCollection.doc(organizationSnapshot.id).set(organization); // save a copy in the trash
          await organizationSnapshot.ref.delete();

          organizationsDeleteCounter++;
        }
      }
    }

    console.log('Delete', organizationsDeleteCounter, '/', organizationsCounter);
  }

  async killSleepingDatabaseConnections() {
    const query = `
    SELECT * FROM (SELECT Id, User, Host, DB, Command, Time, State, SUBSTRING(Info, 1, 10000) AS ShortInfo,
    
    CASE
        WHEN Command = 'Sleep' AND Time > 60 THEN true
        ELSE false
    END AS isAsleepLong,

    CASE
        WHEN Command != 'Sleep'
             AND State != 'Waiting for table metadata lock'
             AND Info NOT LIKE 'ALTER TABLE%'
             AND User = 'firebase'
             AND Time > 600 THEN true
        ELSE false
    END AS isFirebaseLongQuery,

    CASE
        WHEN State = 'Waiting for table metadata lock'
             AND Info LIKE '%pma-meta%'   
             AND Info NOT LIKE 'ALTER TABLE%'   
             AND Time > 5 THEN true
        ELSE false
    END AS isMetaTableLock
    
    FROM information_schema.processlist) processes
    WHERE isFirebaseLongQuery = true OR ((isAsleepLong = true OR isMetaTableLock = true) AND User = 'firebase')
    `;

    const connections = await sql.streamQuery(query);
    const commands = [];
    const isFirebaseLongQueryCommands = [];
    for await (const connection of connections) {
      if (connection.isFirebaseLongQuery) {
        isFirebaseLongQueryCommands.push(JSON.stringify(connection));
        try {
          await sql.query(`KILL ${connection.Id}`);
        } catch (e) {
          console.error('Failed to kill', e.message);
        }
      }

      if ((connection.isAsleepLong || connection.isMetaTableLock) && connection.User == 'firebase') {
        // can kill only firebase connections "You are not owner of thread 43838"
        commands.push(`KILL ${connection.Id}`);
      }
    }
    console.log('Killing', commands.length, 'connections');
    if (commands.length) {
      await sql.query(commands.join('; '));
    }

    if (isFirebaseLongQueryCommands.length) {
      await emailsService.sendFreeFormEmail(
        'tal.grynbaum@powermyanalytics.com',
        'Query running for long',
        JSON.stringify(isFirebaseLongQueryCommands)
      );
    }
  }

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '2GB',
      maxInstances: 150,
    };

    const killSleepingDatabaseConnectionsOpts: functions.RuntimeOptions = {
      ...opts,
      memory: '4GB',
      maxInstances: 9,
    };

    return {
      deleteTasksFiles: functions
        .runWith(opts)
        .pubsub.schedule('0 0 * * *')
        .timeZone('Europe/London')
        .onRun(() => this.deleteTasksFiles()),
      deleteBrokenUsers: functions
        .runWith(opts)
        .pubsub.schedule('0 0 * * *')
        .timeZone('Europe/London')
        .onRun(() => this.deleteBrokenUsers()),
      deleteOldOrganizations: functions
        .runWith(opts)
        .pubsub.schedule('0 23 * * *')
        .timeZone('Europe/London')
        .onRun(() => this.deleteOldOrganizations()),
      deleteUnattachedAccounts: functions
        .runWith(opts)
        .pubsub.schedule('30 23 * * *')
        .timeZone('Europe/London')
        .onRun(() => this.deleteUnattachedAccounts()),
      killSleepingDatabaseConnections: functions
        .runWith(killSleepingDatabaseConnectionsOpts)
        .pubsub.schedule('* * * * *')
        .timeZone('Europe/London')
        .onRun(() => this.killSleepingDatabaseConnections()),
    };
  }
}
