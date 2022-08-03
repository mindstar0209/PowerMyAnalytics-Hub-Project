import {MonitoringScheduler} from './monitoring.scheduler';
import {Task} from '@pma-functions/core/src/scheduler/scheduler';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';

describe('MonitoringScheduler', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let scheduler: MonitoringScheduler;
  beforeEach(async () => {
    scheduler = new MonitoringScheduler(testEnvironment.database, testEnvironment.firestore, testEnvironment.storage);
  });

  it('should find schema monitor to use', async () => {
    const spies = scheduler.monitors.map(m => jest.spyOn(m, 'monitor').mockReturnValue(Promise.resolve([])));

    await scheduler.run({type: 'schema'} as Task);

    const calledAny = spies.some(spy => spy.mock.calls.length > 0);
    expect(calledAny).toEqual(true);
  });

  it('should not find random monitor to use', async () => {
    const spies = scheduler.monitors.map(m => jest.spyOn(m, 'monitor').mockReturnValue(Promise.resolve([])));

    const result = scheduler.run({type: 'random123'} as Task);
    await expect(result).rejects.toThrow("Missing monitor for type 'random123'");

    const calledNone = spies.every(spy => spy.mock.calls.length === 0);
    expect(calledNone).toEqual(true);
  });
});
