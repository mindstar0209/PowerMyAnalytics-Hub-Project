const fs = require('fs');

const puppeteerConfig = {
  launch: {
    // headless: process.env.CI === 'true',
    headless: true,
    args: ['--lang=en-US,en'],
  },
};

if (process.env.PUPPETEER_EXECUTABLE_PATH) {
  puppeteerConfig.launch.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
}

const arm64Executable = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (fs.existsSync(arm64Executable)) {
  puppeteerConfig.launch.executablePath = arm64Executable;
}

module.exports = puppeteerConfig;
