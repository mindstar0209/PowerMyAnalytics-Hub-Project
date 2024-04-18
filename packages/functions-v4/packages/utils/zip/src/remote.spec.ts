import {setupFirebaseTestEnvironment, setupLargeGZFile} from '@pma-functions/core/src/firebase.extend-spec';
import {RemoteUnZipper} from './remote';


describe('RemoteUnZipper', () => {
  const testEnvironment = setupFirebaseTestEnvironment();

  let downloadUrl: string;
  beforeEach(async () => {
    downloadUrl = await setupLargeGZFile(testEnvironment.bucket);
  });

  it('should load large gz file', async () => {
    const unzipper = new RemoteUnZipper(downloadUrl, 'gz');
    const txtContent = await unzipper.load();
    const content = JSON.parse(txtContent as string);

    expect(content.length).toEqual(383_580);
  });
});
