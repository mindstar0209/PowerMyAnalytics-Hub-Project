import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ConnectorReportTask, ConnectorScheduler} from './connector.scheduler';
import {Connector} from '../connector/connector';
import {Metadata, MetadataColor} from '../metadata/metadata';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {Storage} from '@google-cloud/storage';
import {Provider} from '../base.provider';

class DummyConnectorScheduler extends ConnectorScheduler {
  accountParallelCounter = 10;
}

class DummyProvider extends Provider<any> {
  type = 'dummy-test';

  metadata = new Metadata(this.type, 'Dummy Test',
    new MetadataColor('#111111', 'white'));
  auth = null as any;
}

class DummyConnector extends Connector<any> {
  type = 'dummy-test';

  provider = new DummyProvider();
  metadata = new Metadata(this.type, 'Dummy Test');

  config = null as any;

  reports = [];

  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: '',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}

describe('ConnectorScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let connector: Connector;
  let scheduler: ConnectorScheduler;
  beforeEach(async () => {
    connector = new DummyConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
    scheduler = new DummyConnectorScheduler(
      connector,
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.storage
    );
  });

  it('should update accountParallelCounter lock', async () => {
    const refId = 'mailchimp-33369841';

    let snapshot, lock;

    const canRun = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    snapshot = await scheduler.manageRef.child(refId).once('value');
    lock = snapshot.val();
    expect(canRun).toBeTruthy();
    expect(lock.count).toEqual(1);

    await scheduler.postRun({refId} as ConnectorReportTask, null, scheduler.manageRef);
    snapshot = await scheduler.manageRef.child(refId).once('value');
    lock = snapshot.val();
    expect(lock.count).toEqual(0);
  });

  it('should update accountParallelCounter lock using firebase transaction', async () => {
    const refId = 'mailchimp-33369841';

    let snapshot, lock;

    // load the lock
    const canRunPromises = [];
    for (let i = 0; i < scheduler.accountParallelCounter!; i++) {
      canRunPromises.push(scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef));
    }
    await Promise.all(canRunPromises);

    snapshot = await scheduler.manageRef.child(refId).once('value');
    lock = snapshot.val();
    expect(lock.count).toEqual(scheduler.accountParallelCounter);

    // empty the lock
    const postRunPromises = [];
    for (let i = 0; i < scheduler.accountParallelCounter!; i++) {
      postRunPromises.push(scheduler.postRun({refId} as ConnectorReportTask, null, scheduler.manageRef));
    }
    await Promise.all(postRunPromises);

    snapshot = await scheduler.manageRef.child(refId).once('value');
    lock = snapshot.val();
    expect(lock.count).toEqual(0);
  });

  it('should not run base on accountParallelCounter lock', async () => {
    const refId = 'mailchimp-33369841';

    const promises = [];

    // load the lock
    for (let i = 0; i < scheduler.accountParallelCounter!; i++) {
      promises.push(scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef));
    }

    await Promise.all(promises);

    const canRun = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    expect(canRun).toBeFalsy();
  });

  it('should reset accountParallelCounter lock when sec is older then timeout', async () => {
    const refId = 'mailchimp-33369841';

    // load the lock
    for (let i = 0; i < scheduler.accountParallelCounter!; i++) {
      await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    }

    // updating the "sec" value in order to force lock reset
    await scheduler.manageRef
      .child(refId)
      .child('sec')
      .set(Math.floor(Date.now() / 1000) - 540);

    const canRun = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    expect(canRun).toBeTruthy();
  });
});
