import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {AccountsService} from './accounts.service';

describe('Accounts Service', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: AccountsService;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('accounts');
  });
});
