import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {AmazonMWSConnectorScheduler} from './amazonmws.scheduler';
import {AmazonMWSConnector} from '../amazonmws.connector';
import {ConnectorReportTask} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {admin} from '@pma-functions/core/src/firebase';

describe('AmazonMWSConnectorScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let connector: AmazonMWSConnector;
  let scheduler: AmazonMWSConnectorScheduler;
  let refId: string;
  let ref: admin.database.Reference;
  beforeEach(async () => {
    connector = new AmazonMWSConnector(
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.auth,
      testEnvironment.storage
    );
    scheduler = new AmazonMWSConnectorScheduler(
      connector,
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.storage
    );
    refId = 'amazonmws-A21J0N0ZYP0SZ9';
    ref = scheduler.manageRef.child(refId);
  });

  it('should update canRun lock', async () => {
    const canRun = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    const snapshot = await ref.once('value');
    const lock = snapshot.val();

    expect(canRun).toBeTruthy();
    expect(lock.time).toBeDefined();
  });

  it('should not run based on canRun lock', async () => {
    const canRun1 = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    const snapshot1 = await ref.once('value');
    const lock1 = snapshot1.val();

    const canRun2 = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    const snapshot2 = await ref.once('value');
    const lock2 = snapshot2.val();

    expect(canRun1).toBeTruthy();
    expect(canRun2).toBeFalsy();
    expect(lock2.time).toEqual(lock1.time);
  });

  it('should run based on canRun lock', async () => {
    const canRun1 = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    const snapshot1 = await ref.once('value');
    const lock1 = snapshot1.val();

    await ref.update({time: lock1.time - scheduler.restoreWait}); // we do not want to actually wait 1 minute

    const canRun2 = await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);
    const snapshot2 = await ref.once('value');
    const lock2 = snapshot2.val();

    expect(canRun1).toBeTruthy();
    expect(canRun2).toBeTruthy();
    expect(lock2.time).toBeGreaterThan(lock1.time);
  });
});
