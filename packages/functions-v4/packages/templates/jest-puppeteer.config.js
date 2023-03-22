const tsPreset = require('ts-jest/jest-preset');
const puppeteerPreset = require('jest-puppeteer/jest-preset');

const config = {
  ...tsPreset,
  ...puppeteerPreset,
};

config.transformIgnorePatterns = (config.transformIgnorePatterns || []).concat(require('../../jest.config').transformIgnorePatterns);

config.testMatch = ['**/*.tester.spec.ts'];

module.exports = config;
