import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {ConnectorReportTask, ConnectorScheduler} from './connector.scheduler';
import {Connector} from '../connector/connector';
import {Metadata, MetadataColor} from '../metadata/metadata';
import {FirebaseDatabase} from '@firebase/database-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {Storage} from '@google-cloud/storage';
import {Provider} from '../base.provider';
import {accountsService} from '@pma-functions/core/src/services';
import {UserGrantAuth} from '../auth/user-grant.auth';
import {ConnectorConfig} from '../connector/config/connector.config';
import {ConnectorReport} from '../connector/report/connector.report';
import {DataResponse} from '../data-response/data-response';

class DummyConnectorScheduler extends ConnectorScheduler {
  accountParallelCounter = 10;
}

class DummyAuth extends UserGrantAuth {
  constructor() {
    super('dummy-auth', {
      clientId: 'nothing',
      clientSecret: 'nothing',
      tokenHost: 'https://test.com/',
      tokenPath: 'token',
      authorizationHost: 'https://test.com/',
      authorizationPath: 'authorize',
    });
  }

  account(): any {
    return null;
  }
}

class DummyProvider extends Provider<any> {
  type = 'dummy-test';

  metadata = new Metadata(this.type, 'Dummy Test',
    new MetadataColor('#111111', 'white'));
  auth = new DummyAuth();
}

class DummyConfig extends ConnectorConfig {
}

class DummyReport extends ConnectorReport {
  type = 'dummy-report';
}

class DummyConnector extends Connector<any> {
  type = 'dummy-test';

  provider = new DummyProvider();
  metadata = new Metadata(this.type, 'Dummy Test');

  config = new DummyConfig();

  reports = [new DummyReport()];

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
      testEnvironment.storage,
    );
    scheduler = new DummyConnectorScheduler(
      connector,
      testEnvironment.database,
      testEnvironment.firestore,
      testEnvironment.storage,
    );
    scheduler.bucket = testEnvironment.bucket;

    await accountsService.create('dummy-account', {
      name: 'Dummy',
      token: {
        expires_at: 0,
      },
    });
  });

  async function run(task: ConnectorReportTask) {
    const accountSnapshot = await accountsService.get(task.refId);
    return scheduler.run(task, accountSnapshot);
  }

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

  it('should run a config task when type config', async () => {
    const spy = jest.spyOn(scheduler, 'runConfigTask');
    const task = {
      refId: 'dummy-account',
      type: 'config',
    } as ConnectorReportTask;
    await run(task);
    expect(spy).toHaveBeenCalled();
  });

  it('should run a coverage task when type coverage', async () => {
    jest.spyOn(scheduler, 'getMissingCoverageJobs').mockReturnValue(Promise.resolve([]));
    const spy = jest.spyOn(scheduler, 'runCoverageTask');
    const task = {
      refId: 'dummy-account',
      type: 'coverage',
    } as ConnectorReportTask;
    await run(task);
    expect(spy).toHaveBeenCalled();
  });

  async function testReportWith(data: any) {
    const response = Promise.resolve(new DataResponse(data));
    jest.spyOn(connector.reports[0], 'report').mockReturnValue(response);


    const spy = jest.spyOn(scheduler, 'runDataTask');
    const task = {
      refId: 'dummy-account',
      type: 'dummy-report',
      dates: {
        start: '2021-01-01',
        end: '2021-01-02',
      },
      params: {override: 'all'},
    } as ConnectorReportTask;
    await run(task);
    expect(spy).toHaveBeenCalled();
  }

  it('should run a live report task, returning an array', async () => {
    await testReportWith([{test: 1}]);
  });

  it('should run a live report task, returning an iterator', async () => {
    function* myIterator() {
      yield {test: 1};
    }

    await testReportWith(myIterator());
  });

  it('should run a live report task, returning an async iterator', async () => {
    async function* myAsyncIterator() {
      yield {test: 1};
    }

    await testReportWith(myAsyncIterator());
  });

  it('should run a live report task, returning a parent object', async () => {
    const data: any = {
      orders: [{test: 1}],
      line_items: [{test: 5}],
    };
    await testReportWith(data);

    const files = {
      orders: '7dab45ba2a7f41c15160d047eb05e849',
      line_items: '4cc8dcb3f7685375730dbb53647bfb88',
    };

    for (const [type, hash] of Object.entries(files)) {
      const path = `undefined/${type}/${hash}.json`;
      const file = await testEnvironment.bucket.file(path).download();
      const json = JSON.parse(file.toString());
      expect(json[0].test).toEqual(data[type][0].test);
    }
  });
});
