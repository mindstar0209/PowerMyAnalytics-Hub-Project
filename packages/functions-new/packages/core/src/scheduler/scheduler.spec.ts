const firebaseMock = require('firebase-mock')

describe('Scheduler', () => {
  let mockAuth = new firebaseMock.MockFirebase();
  let mockDatabase = new firebaseMock.MockFirebase();
  // const mockSDK = firebaseMock.MockFirebaseSdk((path: string) => path ? mockDatabase.child(path) : mockDatabase, () => mockAuth);
  // const mockApp = mockSDK.initializeApp();

  beforeEach(() => {
    mockDatabase = new firebaseMock.MockFirebase();
    mockDatabase.autoFlush();
    mockAuth = new firebaseMock.MockFirebase();
    mockAuth.autoFlush();
  });

  it('test', async () => {
    const fooRef = mockDatabase.ref.child('foo');

    await fooRef.set('bar')

    expect(fooRef.data).toEqual('bar');
  });
});
