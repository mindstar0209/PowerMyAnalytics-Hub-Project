import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {DbScheduler} from './db.scheduler';
import {UnrecoverableError} from '@pma-functions/shared/src/errors';

describe('DbScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  // let ref: firebase.database.Reference;
  //
  // beforeAll(async () => {
  //   ref = testEnvironment.database.ref().child('scheduler').child('db');
  // });

  let scheduler: DbScheduler;
  beforeEach(async () => {
    scheduler = new DbScheduler(testEnvironment.database, testEnvironment.firestore, testEnvironment.storage);

    jest.spyOn(scheduler, 'getTrackerFiles').mockImplementation(() => Promise.resolve([]));
  });

  it('should fail getting file data if not an array', async () => {
    const caller = () => scheduler.getFilesData(['{}']);
    expect(caller).toThrow(new UnrecoverableError('File must contain an array'));
  });

  it('should fail getting file data if containing `id` field', async () => {
    const caller = () => scheduler.getFilesData(['[{"id": 1}]']);
    expect(caller).toThrow(new UnrecoverableError("File can't contain `id`"));
  });

  it('getting file data should flatten resulting objects', async () => {
    const data = Array.from(scheduler.getFilesData(['[{"a": {"b": 1}}]']));
    expect(data).toEqual([{a_b: 1}]);
  });

  it('should return all files under directory', async () => {
    // TODO Wait for https://github.com/firebase/firebase-tools/pull/3647
    // testEnvironment.storage.ref().listAll()
    //
    // const directory = "test-dir";
    // // Create a couple of files
    // const file1 = tasksBucket.file(`${directory}/1.json`);
    // await file1.save("{}");
    // const file2 = tasksBucket.file(`${directory}/2.txt`);
    // await file2.save("");
    //
    // const files = await scheduler.getTrackerFiles(directory, 1);
    // expect(files.map(f => f.name)).toEqual([]);
  });
});
