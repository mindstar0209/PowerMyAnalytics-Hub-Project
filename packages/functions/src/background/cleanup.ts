import * as functions from 'firebase-functions';
import {dayTime} from '../../../shared/utils/date/date';
import {tasksBucket} from '../firebase';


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

  exports() {
    const opts: functions.RuntimeOptions = {
      timeoutSeconds: 540,
      memory: '2GB',
      maxInstances: 150
    };

    return {
      deleteTasksFiles: functions.runWith(opts).pubsub.schedule('0 0 * * *').timeZone('Europe/London')
        .onRun(() => this.deleteTasksFiles()),
    };
  }
}

