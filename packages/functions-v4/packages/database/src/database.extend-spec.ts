//
// interface TestEnvironmentContext {
//
// }
//
// export function setupMySQLTestEnvironment() {
//   const testEnvironmentContext: TestEnvironmentContext = {} as any;
//
//   //
//   // beforeAll(async () => {
//   //   testEnvironmentContext.env = await initializeTestEnvironment({
//   //     projectId: 'test',
//   //     firestore: {host: 'localhost', port: 8080, rules},
//   //     database: {host: 'localhost', port: 9000},
//   //   });
//   //   const context = testEnvironmentContext.env.unauthenticatedContext();
//   //   testEnvironmentContext.database = context.database();
//   //   testEnvironmentContext.firestore = context.firestore();
//   //
//   //   // Disable logs during testing
//   //   const logEntry = {insert: () => null, update: () => null} as unknown as SystemLogEntry;
//   //   jest.spyOn(SystemLogsService, 'log').mockReturnValue(Promise.resolve(logEntry));
//   // });
//   //
//   // beforeEach(async () => {
//   //   await testEnvironmentContext.env.clearDatabase();
//   //   await testEnvironmentContext.env.clearFirestore();
//   // });
//   //
//   // afterAll(async () => {
//   //   await testEnvironmentContext.env.cleanup();
//   // });
//
//   return testEnvironmentContext;
// }
