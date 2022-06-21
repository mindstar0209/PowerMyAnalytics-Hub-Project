import {setupFirebaseTestEnvironment} from '../../firebase.extend-spec';
import {OrganizationsService} from './organizations.service';

describe('Organizations Service', () => {
  const testEnvironment = setupFirebaseTestEnvironment();
  let collection: OrganizationsService;

  beforeAll(async () => {
    collection = testEnvironment.firestore.collection('organizations');
  });
});
