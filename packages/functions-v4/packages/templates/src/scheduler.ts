import {Job, Scheduler} from '../../core/src/scheduler/scheduler';
import {Task} from '@pma/functions/src/background/tasker/tasker';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {admin} from '../../core/src/firebase';
import { v4 as uuid } from 'uuid';

export class TemplatesScheduler extends Scheduler {
  schedule = '* * * * *'; // Run every minute

  constructor() {
    super('templates');
  }

  async run(task: Task, snapshot: DocumentSnapshot): Promise<Task[]> {
    return [];
  }

  currentMinute() {
    return new Date().getMinutes();
  }

  getTemplatesCollection() {
    return admin.firestore().collection('templates');
  }

  async periodicTasks(): Promise<Job[]> {
    // Every minute create a task for the templates for that minute
    const minute = this.currentMinute();

    const collection = this.getTemplatesCollection();
    const templatesSnapshot = await collection.get();
    const templates = templatesSnapshot.docs;
    const minuteTemplates = templates.filter((doc, i) => i % 60 === minute);

    return minuteTemplates.map(doc => {
      const platform = doc.data().platform

      return {
        collection: collection.path,
        refId: doc.id,
        type: platform,
        tracker: `${platform}/${uuid()}`
      }
    });
  }
}