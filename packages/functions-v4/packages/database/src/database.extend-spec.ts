import {DatabaseService} from './database.service';
interface TestEnvironmentContext {
  db: any;
}

export function setupMySQLTestEnvironment() {
  const testEnvironmentContext: TestEnvironmentContext = {
    db: new DatabaseService({
      host: '127.0.0.1',
      database: 'test-db',
      user: 'test-user',
      password: 'password',
    }),
  } as any;

  return testEnvironmentContext;
}
