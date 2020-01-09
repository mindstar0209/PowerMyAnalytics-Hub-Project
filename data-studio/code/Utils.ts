declare const Logger;

function logAndExecute(connector, functionName, ...args) {
  try {
    const res = connector[functionName](...args);
    console.log(res);
    return res;
  } catch (e) {
    Logger.log('Error: ' + String(e));
    console.error(e);

    const userError = 'There was an unhandled error caused by this connector.';
    connector.throwError(userError, String(e));
  }
}
