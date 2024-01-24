import {DatabaseService} from './database.service';
interface TestEnvironmentContext {
  db: any;
}

export function setupMySQLTestEnvironment() {
  console.log('DATABASE_URL', process.env.DATABASE_URL);
  // https://www.atdatabases.org/docs/mysql-guide-connections
  const parsedUrl = new URL(process.env.DATABASE_URL as string);
  const username = parsedUrl.username;
  const password = parsedUrl.password;
  const host = parsedUrl.hostname;
  const databaseName = parsedUrl.pathname?.replace('/', ''); // 'test-db'

  const testEnvironmentContext: TestEnvironmentContext = {
    db: new DatabaseService({
      host: host,
      database: databaseName,
      user: username,
      password: password,
    }),
  } as any;

  return testEnvironmentContext;
}
