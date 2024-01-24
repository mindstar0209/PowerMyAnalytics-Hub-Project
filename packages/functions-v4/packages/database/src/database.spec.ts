import {setupMySQLTestEnvironment} from './database.extend-spec';

describe('SQLDatabase', () => {
  const testEnvironment = setupMySQLTestEnvironment();
  const db = testEnvironment.db;
  const users = [
    ['Joe', 'joe@test.com'],
    ['Doe', 'doe@test.com'],
    ['Jasmin', 'jasmin@test.com'],
    ['Gail', 'gail@test.com'],
  ];

  beforeAll(async () => {
    await db.query('DROP TABLE IF EXISTS users');
    await db.query('CREATE TABLE IF NOT EXISTS users (id SERIAL NOT NULL PRIMARY KEY, name TEXT, email TEXT)');
    for (const [user, email] of users) {
      await db.query(`INSERT INTO users (name, email) VALUES ('${user}', '${email}')`);
    }
  });

  it('streamQuery function - should return rows with expected structure', async () => {
    const data = db.streamQuery('SELECT id, name, email FROM users');
    let index = 0;
    for await (const row of data) {
      const [user, email] = users[index++];
      expect(row).toEqual({id: expect.any(Number), name: user, email: email});
    }
  });

  it('query function - should return rows with expected structure', async () => {
    const data = await db.query('SELECT id, name, email FROM users');
    let index = 0;
    data.map((row: any) => {
      const [user, email] = users[index++];
      expect(row).toEqual({id: expect.any(Number), name: user, email: email});
    });
  });

  it('CRUD operations - test for create table, insert, remove, drop functions', async () => {
    const data = [{id: 1, name: 'test'}];
    await db.createTable('test', data);
    await db.insert('test', data);
    expect(await db.query('SELECT * FROM test')).toEqual(data);
    await db.remove('test', {id: 1});
    expect(await db.query('SELECT * FROM test')).toStrictEqual([]);
    await db.query('DROP TABLE IF EXISTS test');
  });
});
