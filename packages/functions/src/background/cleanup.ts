import * as functions from 'firebase-functions';
import {dayTime} from '../../../shared/utils/date/date';
import {admin, tasksBucket} from '../firebase';


export class CleanupCron {
  async deleteTasksFiles() {
    const delDate = new Date(Date.now() - 7 * dayTime);
    let startOffset = '';
    while (true) {
      const [files]: any[][] = await tasksBucket.getFiles({
        startOffset: startOffset,
        maxResults: 1000,
        autoPaginate: true
      });
      if (files.length === 0) {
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

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '2GB',
      maxInstances: 150
    };

    return {
      deleteTasksFiles: functions.runWith(opts).pubsub.schedule('0 0 * * *').timeZone('Europe/London')
        .onRun(() => this.deleteTasksFiles()),
      deleteBrokenUsers: functions.runWith(opts).pubsub.schedule('0 0 * * *').timeZone('Europe/London')
        .onRun(() => this.deleteBrokenUsers()),
    };
  }
}

