import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {v4 as uuid} from 'uuid';
import {TemplateTester} from './testers/base.tester';
import {DataStudioTemplateTester} from './testers/data-studio.tester';
import {Template} from '@pma/shared/types/template/template.interface';
import {GoogleSheetsTemplateTester} from './testers/google-sheets.tester';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';
// import {LogsService} from '@pma-functions/logs/src/logs.service';
import {FirebaseFirestore} from '@firebase/firestore-types';

export class TemplatesScheduler extends Scheduler {
  schedule = '* * * * *'; // Run every minute

  static testers: TemplateTester[] = [
    new DataStudioTemplateTester(),
    new GoogleSheetsTemplateTester()
  ];

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: FirebaseStorage | any) {
    super('templates', rtdb, firestore, storage);
  }

  async run(task: Task, snapshot?: FirebaseFirestore.DocumentSnapshot<Template>): Promise<Task[]> {
    if (!snapshot) {
      throw new Error('Missing template snapshot');
    }

    const tester = TemplatesScheduler.testers.find(t => t.types.includes(task.type));
    if (!tester) {
      throw new Error(`Missing tester for type '${task.type}'`);
    }

    const template = snapshot.data() as Template;
    return tester.test(template, task);
  }

  async postRun(task: Task, tracker?: number | null): Promise<Task[]> {
    // TODO
    // const isFailed = (task.failed || 0) >= Scheduler.FAILED_TOLERANCE;
    //
    // const templateSnapshot = await this.getTaskEntity(task);
    // const connectors = templateSnapshot?.get('connectors') || [];
    // if (connectors.length === 1) {
    //   const connector = connectors[0];
    //
    //   if (isFailed) {
    //     // Update Log with error
    //     const reference = this.firestore.collection('connectors').doc(connector);
    //     await LogsService.log(reference as any, 'templateError', {
    //       connector,
    //       pages: [task.page || 0],
    //       messages: task.errors
    //     });
    //   }
    //
    //   if (task.tracker && tracker === null) {
    //     // Update current status in RTDB for DataStudio templates
    //     // TODO maybe read the logs too see if there are other errors in the last hour?
    //     await this.rtdb.ref().child('templateStatus').child(connector).set(isFailed ? false : Date.now());
    //   }
    // }

    return super.postRun(task, tracker);
  }

  currentMinute() {
    return new Date().getMinutes();
  }

  getTemplatesCollection() {
    return admin.firestore().collection('templates');
  }

  async periodicJobs(): Promise<Job[]> {
    // Every minute create a task for the templates for that minute
    const minute = this.currentMinute();

    const collection = this.getTemplatesCollection();
    const templatesSnapshot = await collection.get();
    const templates = templatesSnapshot.docs;
    const minuteTemplates = templates.filter((doc, i) => i % 60 === minute);

    return minuteTemplates.map(doc => {
      const platform = doc.data().platform;

      return {
        collection: collection.path,
        refId: doc.id,
        type: platform,
        tracker: `${platform}/${uuid()}`
      };
    });
  }
}

