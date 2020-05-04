declare const importOAuthDataConnector;

var OAuthDataConnectorIMP = OAuthDataConnectorIMP || importOAuthDataConnector();

declare const DataStudioApp, Session, UrlFetchApp;

interface ConfigField {
  setId(id: string): ConfigField;

  setName(name: string): ConfigField;

  setText(text: string): ConfigField;

  setHelpText(helpText: string): ConfigField;

  setPlaceholder(placeholder: string): ConfigField;

  setAllowOverride(b: boolean): ConfigField;

  setIsDynamic(b: boolean): ConfigField;

  addOption(option: ConfigFieldOption): ConfigField;

}

interface ConfigFieldOption {
  setLabel(label: string): ConfigFieldOption;

  setValue(value: string): ConfigFieldOption;
}

interface Config {
  setDateRangeRequired(b: boolean): Config;

  setIsSteppedConfig(b: boolean): Config;

  newSelectSingle(): ConfigField;
  newSelectMultiple(): ConfigField;

  newTextInput(): ConfigField;

  newInfo(): ConfigField;

  newOptionBuilder(): ConfigFieldOption;

  build(): unknown;
}


class DataConnector extends OAuthDataConnectorIMP {
  readonly endpoint = this.name.replace('_', '-');
  readonly instance = DataStudioApp.createCommunityConnector();

  constructor(private readonly name: string, provider: string) {
    super(provider);
  }

  isAdminUser() {
    try {
      const email: string = Session.getEffectiveUser().getEmail();
      return email.indexOf('@powermyanalytics.com') > -1 || email.indexOf('@ecomiq.com') > -1 || email === 'amitmoryossef@gmail.com' || email === 'michi.miara@gmail.com';
    } catch (e) {
      // Might fail with unknown error if no access to effective user
      console.error('isAdminUser', e);
      return false;
    }
  }

  throwError(userMessage, adminMessage?: string) {
    Logger.log('User Error: ' + userMessage + '\n Admin Error: ' + adminMessage);
    console.error(userMessage, adminMessage);
    const e = new Error(userMessage);

    this.instance
      .newUserError()
      .setDebugText(adminMessage || ('Exception stack: ' + e.stack))
      .setText(userMessage)
      .throwException();
  }

  makeRequest(endpoint, resetAuth = true, oldVersion = false) {
    const token = this.getOAuthService().getAccessToken();
    Logger.log('Requesting', endpoint, token);
    const separator = endpoint.indexOf("?") > -1 ? "&" : "?";
    const fullUrl = (oldVersion ? this.oldBackend : this.backend) + endpoint + separator + "source=google_data_studio";

    let response;
    try {
      response = UrlFetchApp.fetch(fullUrl, {
        headers: {Authorization: 'Bearer ' + token},
        muteHttpExceptions: true
      });
    } catch (e) {
      Logger.log(e);
      this.throwError(e.message, 'There was a problem with UrlFetchApp:fetch');
      return;
    }

    const text = response.getContentText();
    let json;
    try {
      json = JSON.parse(text);
    } catch (e) {
    }

    const resCode = response.getResponseCode();

    if (resetAuth && resCode === 401) {
      this.resetAuth();
    }

    if (resCode !== 200 || !json) {
      let err = json ? json.message : null;
      if (resCode === 408) {
        err = 'Timeout: The request has timed out. Please try again later.';
      }
      if (resetAuth && resCode === 401) {
        err = 'Please click "REFRESH AUTHENTICATION" and reauthenticate with Power My Analytics';
      }
      err = err || 'Request failed! Please contact PMA for support.';
      this.throwError(err, 'Code: ' + resCode + ' - URL: ' + fullUrl + ' - Text: ' + text);
    }

    return json;
  }

  organizationConfig(config: Config) {
    const field = config.newSelectSingle()
      .setId('organizationId')
      .setName('PMA Organization')
      .setHelpText('Group data sources, team members and billing')
      .setIsDynamic(true);

    const organizations = this.makeRequest('http-organizations/');
    organizations.forEach(({id, name}: { id: string, name: string }) => {
      field.addOption(config.newOptionBuilder().setLabel(name).setValue(id));
    });
  }

  accountsConfig(config: Config, organizationId: string) {
    const field = config.newSelectSingle()
      .setId('accountId')
      .setName('User Account')
      .setHelpText('Data source account login or ID for import')
      .setIsDynamic(true);

    const accounts = this.makeRequest(`http-organizations/${organizationId}/accounts/${this.provider}`);
    accounts.forEach(({id, displayName, email}: { id: string, displayName: string, email?: string }) => {
      let name = displayName;
      if (email) {
        name += ' (' + email + ')'
      }
      field.addOption(config.newOptionBuilder().setLabel(name).setValue(id));
    });

    if (accounts.length === 0) {
      this.resetAuth();
      this.throwError('You must reconnect');
    }
  }

  accountConfig(config: Config, organizationId: string, accountId: string) {
    const definitions = this.makeRequest(`connectors-${this.endpoint}-config/?organizationId=${organizationId}&accountId=${accountId}`);

    definitions.forEach(def => {
      switch (def.type) {
        case 'INFO':
          config.newInfo()
            .setId(def.name)
            .setText(def.displayName);
          break;
        case 'TEXTINPUT':
          config.newTextInput()
            .setId(def.name)
            .setName(def.displayName)
            .setHelpText(def.helpText)
            .setAllowOverride(def.parameterControl && def.parameterControl.allowOverride);
          break;
        case 'SELECT_SINGLE':
        case 'SELECT_MULTIPLE':
          const field = def.type === 'SELECT_SINGLE' ? config.newSelectSingle() : config.newSelectMultiple();
          field.setId(def.name)
            .setName(def.displayName)
            .setHelpText(def.helpText)
            .setAllowOverride(def.parameterControl && def.parameterControl.allowOverride);
          def.options.forEach(({label, value}: { label: string, value: string }) => {
            field.addOption(config.newOptionBuilder().setLabel(label).setValue(value));
          });
          break;
        default:
          this.throwError('PMA: This connector config is not ready', 'Config type is not supported');
      }
    });
  }

  configText(config: Config) {
    config.newInfo()
      .setId('text1')
      .setText('Select or create a PMA Organization to group data sources, team members and billing within your Power My Analytics data hub.  For more information, visit https://support.powermyanalytics.com/portal/kb/articles/organizations.');

    config.newInfo()
      .setId('text2')
      .setText('Then, select a User Account for this data source with access to the desired data for import.');
  }

  getConfig(request) {
    if (!this.isAuthValid()) {
      this.resetAuth();
      this.throwError('You must reconnect');
    }

    const params = request.configParams || {};
    const config: Config = this.instance.getConfig();

    this.configText(config);

    this.organizationConfig(config);
    if ('organizationId' in params) {
      this.accountsConfig(config, params.organizationId);
    }
    if ('accountId' in params) {
      this.accountConfig(config, params.organizationId, params.accountId)
    } else {
      config.setIsSteppedConfig(true);
    }

    config.setDateRangeRequired(true);

    return config.build();
  }


  getSchema(request) {
    const config = request.configParams || {};
    const definitions = this.makeRequest(`connectors-${this.endpoint}-schema?${this.createURLConfigParams(config).join("&")}`);

    const fields = this.instance.getFields();
    const types = this.instance.FieldType;
    const aggregations = this.instance.AggregationType;

    definitions.forEach(def => {
      let field, formulaField = null;
      if (def.semantics && def.semantics.conceptType === 'METRIC') {
        field = fields.newMetric()
          .setType(types.NUMBER)
          .setAggregation(aggregations.SUM);

        if (def.formula) {
          field.setFormula(def.formula);
        } else {
          // const aggregation = def.defaultAggregationType || 'SUM';
          // formulaField = {formula: aggregation + '(' + def.name + ')'};
        }

        if (def.defaultAggregationType) {
          field.setAggregation(aggregations[def.defaultAggregationType])
        }
      } else {
        field = fields.newDimension()
          .setType(types.TEXT);
      }

      field.setId(def.name)
        .setName(def.label)
        .setDescription(def.description);

      if (def.formula) {
        field.setFormula(def.formula);
      }

      if (def.semantics && def.semantics.semanticType) {
        //  IMAGE may only be used for calculated fields.
        if (def.semantics.semanticType === 'IMAGE') {
          field.setType(types.URL);
          // formulaField = {formula: `IMAGE(${def.name})`, type: types.IMAGE}
        } else {
          field.setType(types[def.semantics.semanticType]);
        }
      }

      if (def.tables.length === 1) {
        field.setGroup(def.tables[0]);
      }

      if (formulaField) {
        console.log('Creating formula field', formulaField);
        // field.setIsHidden(true);
        const fieldName = field.getName();
        field.setName(fieldName + ' Hidden');

        fields.newMetric()
          .setId(field.getId() + '_calc')
          .setName(fieldName)
          .setDescription(field.getDescription())
          .setFormula(formulaField.formula)
          .setType(formulaField.type);
      }

    });

    return {schema: fields.build()};
  }

  getData(request) { // Returns the tabular data for the given request.
    const config = request.configParams || {};
    if ('organizationId' in config) {
      return this.getVData(request);
    } else {
      return this.getVData(request, true);
    }
  }

  createURLConfigParams(config: any) {
    const params = [];

    if ('organizationId' in config) {
      params.push('organizationId=' + config.organizationId);
      // delete config.organizationId;
    }

    if ('accountId' in config) {
      params.push('accountId=' + config.accountId);
      // delete config.organizationId;
    }

    params.push('config=' + encodeURIComponent(JSON.stringify(config)));

    return params;
  }

  buildDataURL(config: any, start: string, end: string, fields: string[]): string {
    let url = 'connectors-' + this.endpoint + '-report?';

    url += this.createURLConfigParams(config).join("&");

    url += '&start=' + encodeURIComponent(start) + '&end=' + encodeURIComponent(end);
    url += '&fields=' + fields.join(',');


    return url;
  }

  buildTable(data: any[], schema: any[]) {
    return data.map((datum) => ({
      values: schema.map((field) => {
        let val = datum[field.name];

        switch (field.dataType) {
          case 'NUMBER':
            val = Number(val);
            break;
          case 'STRING':
            // If it claims to be a code, but it is a string, it is a name.
            if (field.semantics && field.semantics.semanticType == 'METRO_CODE') {
              val = Number(val);
              val = String(val > 0 ? 200000 + val : 0);
            }

            if (isNaN(val) && field.semantics && field.semantics.semanticGroup == 'DATETIME') {
              if (field.semantics.semanticType == 'YEAR_MONTH_DAY') {
                val = val.substr(0, 10).split('-').join('')
              } else if (field.semantics.semanticType == 'YEAR_MONTH_DAY_HOUR') {
                val = val.substr(0, 13).split('-').join('').replace('T', '').replace(/ /, '')
                if (val.length === 8) {
                  val += '00';
                }
              }
            }
        }

        return val;
      })
    }));
  }

  getVData(request, oldVersion = false) { // Returns the tabular data for the given request.
    const config = request.configParams || {};
    if (!request.dateRange) {
      this.throwError('Request made with no date range.', JSON.stringify(request));
    }

    const start = request.dateRange.startDate;
    const end = request.dateRange.endDate;
    const fieldNames = request.fields.map((field) => field.name);

    const response = this.makeRequest(this.buildDataURL(config, start, end, fieldNames), false, oldVersion);

    const data = response.data;
    const schema = response.schema;

    console.log('Data', data.length);
    console.log('Schema', schema.length);

    const table = this.buildTable(data, schema);

    Logger.log('Done successfully');
    return {schema: schema, rows: table};
  }
}
