import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {v4 as uuid} from 'uuid';
import {TemplateTester} from './testers/base.tester';
import {DataStudioTemplateTester} from './testers/data-studio.tester';
import {Template} from '@pma/shared/types/template/template.interface';
import {GoogleSheetsTemplateTester} from './testers/google-sheets.tester';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseStorage} from '@firebase/storage-types';

export class TemplatesScheduler extends Scheduler {
  schedule = '* * * * *'; // Run every minute

  static testers: TemplateTester[] = [
    new DataStudioTemplateTester(),
    new GoogleSheetsTemplateTester()
  ];

  constructor(rtdb: FirebaseDatabase, storage: FirebaseStorage | any) {
    super(rtdb, storage,'templates');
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

    // Update current status in RTDB for DataStudio templates
    // if (!this.templateModel) {
    //   await admin.database().ref().child('templateStatus').child(templateConnectorType).set(errorPages.length === 0 ? Date.now() : false);
    //   // Update Log with error
    //   if (errorPages.length > 0) {
    //     const reference = admin.firestore().collection('connectors').doc(templateConnectorType);
    //     await LogsService.log(reference, 'templateError', {
    //       connector: templateConnectorType,
    //       pages: errorPages,
    //       messages: errorMessages
    //     });
    //   }
    // }


    return [];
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

