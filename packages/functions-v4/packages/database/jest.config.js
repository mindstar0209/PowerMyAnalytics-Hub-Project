module.exports = {
  ...require('../../jest.config'),
  globalSetup: '<rootDIr>/../../node_modules/@databases/mysql-test/lib/jest/globalSetup',
  globalTeardown: '<rootDIr>/../../node_modules/@databases/mysql-test/lib/jest/globalTeardown',
};
