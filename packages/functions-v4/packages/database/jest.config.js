module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    globalSetup: '<rootDIr>/../../../../node_modules/@databases/mysql-test/lib/jest/globalSetup.js',
    globalTeardown: '<rootDIr>/../../../../node_modules/@databases/mysql-test/lib/jest/globalTeardown.js',
};