declare var importDataConnector;
var DataConnectorIMP = DataConnectorIMP || importDataConnector();

declare var REPLACE_THIS;
var connector = REPLACE_THIS;

/** oAuth Functions **/
function getAuthType(...args) {
  return logAndExecute(connector, 'getAuthType', ...args);
}

function getOAuthService(...args) {
  return logAndExecute(connector, 'getOAuthService', ...args);
}

function authCallback(...args) {
  return logAndExecute(connector, 'authCallback', ...args);
}

function isAuthValid(...args) {
  return logAndExecute(connector, 'isAuthValid', ...args);
}

function resetAuth(...args) {
  return logAndExecute(connector, 'resetAuth', ...args);
}

function get3PAuthorizationUrls(...args) {
  return logAndExecute(connector, 'get3PAuthorizationUrls', ...args);
}

function isAdminUser(...args) {
  return logAndExecute(connector, 'isAdminUser', ...args);
}


/** Connector Functions **/
function getConfig(...args) {
  return logAndExecute(connector, 'getConfig', ...args);
}

function getSchema(...args) {
  return logAndExecute(connector, 'getSchema', ...args);
}

function getData(...args) {
  return logAndExecute(connector, 'getData', ...args);
}
