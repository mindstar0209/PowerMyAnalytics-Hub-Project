import * as functions from 'firebase-functions';

export function overrideConsoleWithLogger() {
  console.log = functions.logger.log;
  console.warn = functions.logger.warn;
  console.error = functions.logger.error;
  console.info = functions.logger.info;
  console.debug = functions.logger.debug;
}
