import {SystemLogEntry, SystemLogsService} from './services/system-logs/system-logs.service';
import {servicesInitFirebase} from './services';
import {firestore} from './firebase';

export function setupFirebaseOnlineEnvironment() {
  beforeAll(async () => {
    servicesInitFirebase(firestore());

    // Disable logs during testing
    const logEntry = {insert: () => null, update: () => null} as unknown as SystemLogEntry;
    jest.spyOn(SystemLogsService, 'log').mockReturnValue(Promise.resolve(logEntry));
  });
}
