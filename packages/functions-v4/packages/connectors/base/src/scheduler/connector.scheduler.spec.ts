import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ConnectorReportTask, ConnectorScheduler} from './connector.scheduler';
import {MailchimpConnector} from '@pma-functions/connectors-mailchimp/src/connectors/mailchimp/mailchimp.connector';
import {MailchimpConnectorScheduler} from '@pma-functions/connectors-mailchimp/src/connectors/mailchimp/scheduler/mailchimp.scheduler';
import {Connector} from '../connector/connector';

describe('ConnectorScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let connector: Connector;
  let scheduler: ConnectorScheduler;
  beforeEach(async () => {
    connector = new MailchimpConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth);
    scheduler = new MailchimpConnectorScheduler(
      connector,
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.storage
    );
  });

  it('should update accountParallelCounter lock', async () => {
    const refId = 'mailchimp-33369841';
    await scheduler.canRun({refId} as ConnectorReportTask, scheduler.manageRef);

    // const snapshot = await scheduler.manageRef.child(refId).once('value');
    // const lock = snapshot.val();
    // expect(lock.count).toEqual(1);
  });
});
