var BACKEND = 'https://us-central1-pma-auth.cloudfunctions.net/';
var CONNECTOR_NAME = "facebook_ads";

var BASE_NAME = CONNECTOR_NAME.split("_")[0];

var ENDPOINT = CONNECTOR_NAME.replace("_", "-");

var connector = connector || {}; // Define namespace
connector.instance = DataStudioApp.createCommunityConnector();
connector.OAUTH = {
  serviceName: "pma",
  connectorName: CONNECTOR_NAME,
  type: 'OAUTH2', // oAuth type
  clientId: 'PMA-GDS-YW1pdA', // Public client/application ID
  clientSecret: '79ca3fdc7d11e22763adaa6c08e31c1c99eababe', // Private key/secret
  authorizationURL: 'https://auth.powermyanalytics.com/auth/' + BASE_NAME, // Authorization URL
  tokenURL: BACKEND + 'dataStudio-auth', // Access token URL
};

connector.isAdminUser = function () { // Admin is a user with a powermyanalytics email
  try {
    var userEmail = Session.getEffectiveUser().getEmail();

    return userEmail.indexOf('@powermyanalytics.com') > -1 || userEmail.indexOf("@ecomiq.com") > -1 || userEmail == "amitmoryossef@gmail.com";
  } catch (e) {
    console.warn("isAdminUser", e);
    return false;
  }
};

connector.throwError = function (userMessage, adminMessage) {
  console.error(userMessage, adminMessage);
  var e = new Error(userMessage);

  connector.instance
    .newUserError()
    .setDebugText(adminMessage || ('Exception stack: ' + e.stack))
    .setText(userMessage)
    .throwException();
};

connector.getConfig = function (request) {
  var errors = {
    400: function () {
      resetAuth();
    }
  };
  var config = makeRequest("connectors-" + ENDPOINT + "-config", errors);
  console.log(config);
  return {
    configParams: config,
    dateRangeRequired: true
  }
};

connector.getSchema = function (request) {
  var config = request.configParams || {};

  return {schema: makeRequest("connectors-" + ENDPOINT + "-schema?config=" + encodeURIComponent(JSON.stringify(config)) + "&lang=" + encodeURIComponent(config.languageCode))};
};

connector.getData = function (request) { // Returns the tabular data for the given request.
  var config = request.configParams || {};
  if (!request.dateRange) {
    connector.throwError("Request made with no date range.", JSON.stringify(request));
  }

  var start = request.dateRange.startDate;
  var end = request.dateRange.endDate;
  var fieldNames = request.fields.map(function (field) {
    return field.name
  });

  var url = "connectors-" + ENDPOINT + "-report";
  url += "?config=" + encodeURIComponent(JSON.stringify(config));
  url += "&start=" + encodeURIComponent(start) + "&end=" + encodeURIComponent(end);
  url += "&fields=" + fieldNames.join(',');
  var response = makeRequest(url);

  var data = response.data;
  var schema = response.schema;

  console.log("Data", data);

  Logger.log(data);

  var table = data.map(function (datum) {
    return {
      values: schema.map(function (field) {
        var val = datum[field.name];

        switch (field.dataType) {
          case "NUMBER":
            val = Number(val);
            break;
          case "STRING":
            // If it claims to be a code, but it is a string, it is a name.
            if (field.semantics && field.semantics.semanticType == "METRO_CODE") {
              val = Number(val);
              val = String(val > 0 ? 200000 + val : 0);
            }

            if (isNaN(val) && field.semantics && field.semantics.semanticGroup == "DATETIME") {
              if (field.semantics.semanticType == "YEAR_MONTH_DAY") {
                val = val.substr(0, 10).split("-").join("")
              } else if (field.semantics.semanticType == "YEAR_MONTH_DAY_HOUR") {
                val = val.substr(0, 13).split("-").join("").replace("T", "").replace(/ /, "")
              }
            }
        }

        return val;
      })
    };
  });

  console.log("Table", table);
  console.log("Schema", schema);

  return {schema: schema, rows: table};
};


/** OAuth2 Authentication code */

connector.getAuthType = function () {
  return {type: connector.OAUTH.type};
};

function getOAuthService() { // This builds an OAuth2 service
  return OAuth2.createService(connector.OAUTH.serviceName)
    .setAuthorizationBaseUrl(connector.OAUTH.authorizationURL)
    .setTokenUrl(connector.OAUTH.tokenURL)
    .setClientId(connector.OAUTH.clientId)
    .setClientSecret(connector.OAUTH.clientSecret)
    .setPropertyStore(PropertiesService.getUserProperties())
    .setScope("pma")
    .setCallbackFunction('authCallback')
    .setParam('approval_prompt', 'force');
}

function authCallback(request) { // returns the OAuth2Service
  var autoClose = "<script>if (window.top) { window.top.close() }</script>";
  var authorized = getOAuthService().handleCallback(request);
  if (authorized) {
    return HtmlService.createHtmlOutput('Success! You can close this tab.' + autoClose);
  }
  return HtmlService.createHtmlOutput('Denied. You can close this tab');
}

function isAuthValid() {
  var service = getOAuthService();
  return service ? service.hasAccess() : false;
}

function resetAuth() { // This will allow the user to re-authenticate with the external OAuth2 provider.
  getOAuthService().reset();
}

function makeRequest(endpoint, errors) {
  var authService = getOAuthService();
  var token = authService.getAccessToken();
  console.log("Requesting", endpoint, token);
  var fullUrl = BACKEND + endpoint;
  var response = UrlFetchApp.fetch(fullUrl, {
    headers: {Authorization: 'Bearer ' + token},
    muteHttpExceptions: true
  });

  var text = response.getContentText();
  var json;
  try {
    json = JSON.parse(text);
  } catch (e) {
  }

  var resCode = response.getResponseCode();
  if (errors && String(resCode) in errors) {
    errors[String(resCode)](json);
  }

  if (resCode != 200 || !json) {
    var errContent = json ? json.message :
      resCode == 408 ? "Timeout: The request has timed out. Please try again later." :
        "Request failed! Please contact PMA for support.";
    connector.throwError(errContent, "Code: " + resCode + " - URL: " + fullUrl + " - Text: " + text);
    return;
  }

  console.log("MakeRequest", json);
  return json;
}


function get3PAuthorizationUrls() { // Returns the authorization url if service is defined.
  var service = getOAuthService();
  return service ? service.getAuthorizationUrl() : false;
}

/** Google Apps Scripts Util **/

function logAndExecute(functionName, parameter) {
  var isAdmin = connector.isAdminUser();
  if (isAdmin) {
    var paramString = JSON.stringify(parameter, null, 2);
    console.log([functionName, 'request', paramString]);
  }

  try {
    var returnObject = connector[functionName](parameter);

    if (isAdmin) {
      var returnString = JSON.stringify(returnObject, null, 2);
      console.log([functionName, 'response', returnString]);
    }

    return returnObject;
  } catch (e) {
    console.error(e);

    var userError = "There was an unhandled error caused by this connector.";
    try {
      if (e.message.startsWith("Exception: Timeout:")) {
        userError = "The request has timed out. Please try again later."
      }
    } catch (err) {
      console.error("Failed to check if error is timeout.");
    }
    connector.throwError(userError, String(e));
  }
}

function getAuthType() {
  return logAndExecute('getAuthType', undefined);
}

function getConfig(request) {
  if (isAuthValid()) {
    try {
      return logAndExecute('getConfig', request);
    } catch (e) { // If error config, disconnect user
      getOAuthService().reset();
      throw e;
    }
  }
  return {configParams: []};
}

function getSchema(request) {
  return logAndExecute('getSchema', request);
}

function getData(request) {
  return logAndExecute('getData', request);
}

function isAdminUser() {
  return logAndExecute('isAdminUser', null);
}
