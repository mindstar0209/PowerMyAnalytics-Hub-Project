import {GoogleAnalyticsConnectorConfig, MigratedDataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Token} from 'simple-oauth2';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {FacebookAccount, FacebookOAuthProvider} from './facebook.oauth';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {
  accountStatus,
  adsetsCurrencyFields,
  adsetsFields,
  adsFields,
  attributionFields,
  availableActionBreakdowns,
  availableBreakdowns,
  campaignsCurrencyFields,
  campaignsFields,
  creativesFields,
  effectiveStatus,
  imagesFields,
  insightsFields,
  lengthLimitedFields,
  liveBreakdowns,
  liveBreakdownsFields,
  liveBreakdownsFieldsSemanticType,
  pixelsFields,
  siteSourceName,
  standardEvents,
  utmFields,
  utmVariableMapping,
  utmVariableMappingFromInsights,
} from './facebook.config';
import {monthTime, toShortISO, weekTime} from '../../../../shared/utils/date/date';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import * as url from 'url';
import {AsyncDataResponse, DataResponse} from '../base/data-response/data-response';
import * as express from 'express';
import {BadRequestError} from '../../utils/errors/errors';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {ReportFilter} from '../../../../shared/types/filter/filter';
import {accountsService} from '../../services';
import {DEFAULT_LANG} from '../../utils/schema-maker/schema-maker';

export interface FacebookAdAccount {
  id: string;
  name: string;

  account_status: number;
  customconversions?: {
    data: {id: string; name: string}[];
  };
  custom: Dictionary<string>;
  business?: {
    name: string;
  };
  business_name?: string;
}

type FacebookAdsType =
  | 'insights'
  | 'campaign_insights'
  | 'account_insights'
  | 'pixels_list'
  | 'pixels_data'
  | 'creatives'
  | 'ads'
  | 'adsets'
  | 'campaigns'
  | 'images';
const attributionReportTypes: FacebookAdsType[] = ['insights', 'campaign_insights', 'account_insights'];
const accountReportTypes: FacebookAdsType[] = [
  'pixels_list',
  'pixels_data',
  'creatives',
  'ads',
  'adsets',
  'campaigns',
  'images',
];

export interface FacebookAdsReportDataConfig extends ReportDataConfig {
  type: FacebookAdsType;
  account: string;
  action_attribution_windows?: string;
  action_attribution_setting?: string | null;
  is_skadnetwork_attribution?: string | null;
  page?: {
    limit?: number;
    after?: string;
  };
}

export class FacebookAdsConnector extends MigratedDataConnector<
  FacebookAccount,
  FacebookOAuthProvider,
  FacebookAdsReportDataConfig
> {
  title = 'Facebook Ads';
  logoName = 'facebook/facebook';

  configMainKey = 'account';

  isCurrencySupported = true;
  isBucketsSupported = true;

  dateRangeInvariant = new Set<FacebookAdsType>(['creatives', 'ads', 'adsets', 'campaigns', 'images']);
  tablesPriority = ['account_insights', 'campaign_insights', 'insights', 'campaigns', 'adsets']; // making account_insights unreachable because data is not summing up across IOS14 and non IOS14 campaigns
  dateRangeSensitive = {
    account_insights: Infinity, // Async report. If it fails, don't change to 60, instead perform a date range split
    campaign_insights: Infinity,
    insights: Infinity,
  };

  tablesJoin = {
    campaign_insights: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    insights: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
      adsets: {
        isUnique: true,
        keys: ['adset_id'],
        extra: {
          campaigns: {
            isUnique: true,
            keys: ['campaign_id'],
          },
        },
      },
      ads: {
        isUnique: true,
        keys: ['ad_id'],
        extra: {
          creatives: {
            isUnique: true,
            keys: ['creative_id'],
            extra: {
              images: {
                keys: ['image_hash'],
              },
            },
          },
          adsets: {
            isUnique: true,
            keys: ['adset_id'],
            extra: {
              campaigns: {
                isUnique: true,
                keys: ['campaign_id'],
              },
            },
          },
        },
      },
    },
    adsets: {
      campaigns: {
        isUnique: true,
        keys: ['campaign_id'],
      },
    },
    ads: {
      creatives: {
        isUnique: true,
        keys: ['creative_id'],
        extra: {
          images: {
            isUnique: true,
            keys: ['image_hash'],
          },
        },
      },
      adsets: {
        isUnique: true,
        keys: ['adset_id'],
        extra: {
          campaigns: {
            isUnique: true,
            keys: ['campaign_id'],
          },
        },
      },
    },
    creatives: {
      images: {
        isUnique: true,
        keys: ['image_hash'],
      },
      ads: {
        isUnique: true,
        keys: ['creative_id'],
        extra: {
          adsets: {
            isUnique: true,
            keys: ['adset_id'],
          },
        },
      },
    },
  };

  googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name', 'campaign_id', 'publisher_platform', 'platform_position'], // publisher platform and position are breakdowns. Added to the request, not to the import
    adContent: ['utm_content', 'adset_name', 'adset_id'],
    keyword: ['utm_term', 'ad_name', 'ad_id'],
    adDestinationUrl: ['link_url'],
    adCost: ['spend'],
    adClicks: ['actions_link_click'],
    impressions: ['impressions'],
  };

  dataStudioConfig = {
    appsScriptId: '1H9nNd4uOXd_nRm42vDjx_v6dwrNRyBTqcZzew0UqMeW8wenviNRT6Wwf',
    deploymentId: 'AKfycbxGg02Gvr4mgqIEGf1sa2eyflhgVSZ_yBvfTqJ0udF7C_oKsrrxBUc',
    templateId: '4d67bdcf-f9e9-4eea-a2a7-365296c21945',
  };

  reportTypes: FacebookAdsType[] = attributionReportTypes.concat(accountReportTypes);

  constructor() {
    super('facebook_ads', new FacebookOAuthProvider());
    this.init();
    this.templateTester.memoryRequired = '4GB'; // Facebook ads template is large and requires a lot of memory
  }

  async getAdAccounts(token: Token, businessFields = true): Promise<FacebookAdAccount[]> {
    const accountsFields = ['name', 'account_id', 'account_status', 'customconversions.fields(id,name).limit(1000)'];
    if (businessFields) {
      accountsFields.push('business');
      accountsFields.push('business_name');
    }
    try {
      let adAccounts: FacebookAdAccount[] = await this.provider.requestSync('me/adaccounts', token, accountsFields, {
        limit: 1000,
      });

      // filter out deactivated sub-accounts #2490
      adAccounts = adAccounts.filter(d => !(accountStatus[String(d.account_status)] === 'CLOSED'));

      // Build custom conversions for account
      adAccounts.forEach(d => {
        d.custom = {};
        if (d.customconversions) {
          d.customconversions.data.forEach(({id, name}) => (d.custom[id] = name));
        }
        delete d.customconversions;
      });

      return adAccounts;
    } catch (e) {
      if (e.message.indexOf('business_management') && businessFields) {
        return this.getAdAccounts(token, false);
      }
      throw e;
    }
  }

  buildAttributionWindows() {
    const click = {
      '1d_click': '1 Day Click',
      '7d_click': '7 Days Click',
      '28d_click': '28 Days Click',
    };
    const view = {
      '1d_view': '1 Days View',
      '7d_view': '7 Days View',
      '28d_view': '28 Days View',
    };

    const windows: Dictionary<string> = {
      '': 'Default (Adset Settings)',
      none: 'No Attribution',
      ...click,
      ...view,
    };
    Object.entries(click).forEach(([cId, cName]) =>
      Object.entries(view).forEach(([vId, vName]) => (windows[[cId, vId].join(',')] = [cName, vName].join(' + ')))
    );

    return windows;
  }

  async accountConfig(account: FacebookAccount): Promise<ConfigItem[]> {
    const adAccounts = await this.getAdAccounts(account.token);
    // const windows = this.buildAttributionWindows();

    await accountsService.update(this.provider.id(account), {accounts: adAccounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Ad Accounts',
        helpText: 'Select the account you want to report on',
        options: adAccounts.map(a => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'action_attribution_setting',
        displayName: 'Action Attribution Setting',
        helpText:
          'Select the attribution setting to report on (by default, we use your adset level attribution settings)',
        integrations: {ga: false},
        options: [
          {label: 'Default (Adset Attribution Setting)', value: ''},
          {label: 'Account Attribution Setting', value: 'account'},
        ],
      },
      {
        type: 'SELECT_SINGLE',
        name: 'is_skadnetwork_attribution',
        displayName: 'Is Campaign using SKAdNetwork?',
        helpText:
          'Flag to indicate that the campaign will be using SKAdNetwork, which also means that it will only be targeting iOS 14.x and above',
        integrations: {ga: false},
        options: [
          {label: 'Default (Get all campaigns)', value: ''},
          {label: 'Yes (only iOS14.x and above)', value: 'true'},
          {label: 'No (before iOS14.x)', value: 'false'},
        ],
      },
    ];
  }

  reportTypeFilter(type: FacebookAdsType, config: FacebookAdsReportDataConfig): ReportFilter | null {
    if (!config.is_skadnetwork_attribution) {
      return null;
    }
    return {
      conditionGroups: [
        {
          includeExclude: 'include',
          conditions: [
            {
              field: 'is_skadnetwork_attribution',
              operator: '=',
              value: config.is_skadnetwork_attribution === 'true',
            },
          ],
        },
      ],
    };
  }

  getConfigName(account: FacebookAccount, config: any) {
    const adAccounts = account.accounts || [];
    const adAccount = adAccounts.find(a => a.id === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return this.adAccountName(adAccount);
  }

  async schema(req?: express.Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    const extractFormulas: {
      name: string;
      field: string;
      key: string;
      label: string;
      description?: string;
      tables: string[];
    }[] = [];
    const attributionTables = ['insights', 'campaign_insights', 'account_insights'];

    const formulaFields = new Set(schema.filter(f => f.formula).map(f => f.name));
    Object.entries(attributionFields).forEach(([key, fields]) => {
      fields.forEach(f => {
        const dbFieldName = key + '_' + f.key;
        const name = dbFieldName.replace(/\./g, '__');

        if (!formulaFields.has(name)) {
          extractFormulas.push({field: key, name, ...f, tables: attributionTables});
        }
      });
    });

    // add account status field #2820
    schema.push({
      name: 'account_status',
      tables: this.reportTypes,
      label: 'Account Status',
      description: 'The account status.',
      dependencies: [this.configMainKey],
      dataType: 'STRING',
      semantics: {
        conceptType: 'DIMENSION',
        semanticType: 'TEXT',
      },
    });

    // Add custom conversions
    if (req && 'accountSnapshot' in req) {
      const config = this.getReqConfig(req);
      const relevantAccountIds = config[this.configMainKey] as Set<string>;

      const allFbAccounts = (req as any).accountSnapshot.get('accounts') || [];
      const fbAccounts = allFbAccounts.filter(({id}: any) => relevantAccountIds.has(id));
      if (fbAccounts.length < relevantAccountIds.size) {
        throw new BadRequestError(
          'Can not access one or more of these facebook accounts. Please reconnect. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/reconnect-a-source-in-data-studio'
        );
      }

      const customTypes: Dictionary = {
        actions: '',
        action_values: ' Conversion Value',
      };
      fbAccounts.forEach((fbAccount: FacebookAdAccount) => {
        if (fbAccount.custom) {
          Object.keys(fbAccount.custom).forEach(convId => {
            Object.keys(customTypes).forEach(type => {
              extractFormulas.push({
                name: type + '_' + convId,
                field: type,
                key: `offsite_conversion.custom.${convId}`,
                label: fbAccount.custom[convId] + customTypes[type],
                tables: attributionTables,
              });
            });
          });

          // Sum of all custom metrics
          schema.push({
            name: 'actions_custom_total_' + fbAccount.id,
            tables: attributionTables,
            label: 'Website Conversions ' + fbAccount.name,
            description: 'Sum of all custom metrics.',
            dataType: 'NUMBER',
            formula: Object.keys(fbAccount.custom)
              .map(c => `SUM(actions_${c})`)
              .join(' + '),
            semantics: {
              conceptType: 'METRIC',
              semanticGroup: 'NUMERIC',
            },
          });
        }
      });

      // Sum of all custom metrics for all selected accounts.
      schema.push({
        name: 'actions_custom_total',
        tables: attributionTables,
        label: 'Website Conversions',
        description: 'Sum of all custom metrics for all accounts.',
        dataType: 'NUMBER',
        formula: fbAccounts.map((c: FacebookAdAccount) => `SUM(actions_custom_total_${c.id})`).join(' + '),
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
        },
      });
    }

    // add Live Breakdowns to schema
    liveBreakdownsFields.forEach(breakdown => {
      schema.push({
        name: breakdown,
        requestColumn: breakdown,
        tables: attributionTables,
        label: readableName(breakdown),
        description: `Breakdown by ${readableName(breakdown)}.`,
        dataType: 'STRING',
        live: true,
        semantics: {
          conceptType: 'DIMENSION',
          semanticType: (liveBreakdownsFieldsSemanticType[breakdown] || 'TEXT') as any,
        },
      });
    });

    // Add extraction formulas
    for (const extract of extractFormulas) {
      // Super complex formula:
      // const extractedValues = `REGEXP_EXTRACT(${extract.field}_raw, '${extract.key}":{(.*?)}')`;
      // const clickExtractionKey = 'CONCAT(click_attribution, \'d_click":"(.*?)"\')';
      // const viewExtractionKey = 'CONCAT(view_attribution, \'d_view":"(.*?)"\')';
      // const extractValue = (key: string) => `NARY_MAX(CAST(REGEXP_EXTRACT(${extractedValues}, ${key}) AS NUMBER), 0)`;
      // formula: `${extractValue(clickExtractionKey)} + ${extractValue(viewExtractionKey)}`,

      schema.push({
        name: extract.name,
        tables: attributionTables,
        label: extract.label,
        description: extract.description || '',
        dataType: 'NUMBER',
        live: extract.field === 'unique_actions',
        dependencies: [
          extract.field + '_raw',
          // 'click_attribution',
          // 'view_attribution',
        ],
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'NUMERIC',
        },
      });
    }

    // Create a dictionary
    const schemaDict: Dictionary<SchemaItem> = {};
    schema.forEach(item => (schemaDict[item.name] = item));

    // get the metadata and add the dummy data for the inner _raw fields
    const [, metadataDict] = await this.schemaMaker.getMetadata(DEFAULT_LANG);

    // for each item in the schemaDict, add dummy data from metadataDict
    Object.entries(schemaDict).forEach(([name]) => {
      if (metadataDict[name] && 'dummy' in metadataDict[name]) {
        schemaDict[name].dummy = metadataDict[name].dummy;
      }
    });

    const addCostPerItem = (name: string, item: SchemaItem) => {
      schemaDict[name] = {
        name: name,
        tables: item.tables,
        label: 'Cost per ' + item.label,
        description: 'Cost per ' + item.description,
        dataType: 'NUMBER',
        formula: `SUM(spend)/SUM(${item.name})`,
        dependencies: item.dependencies,
        semantics: {
          conceptType: 'METRIC',
          semanticGroup: 'CURRENCY',
          semanticType: 'CURRENCY_USD',
        },
      };
    };

    // Add actions cost
    Object.entries(schemaDict).forEach(([k, item]) => {
      ['actions', 'unique_actions', 'conversions'].forEach(type => {
        if (k.startsWith(type + '_')) {
          const costName = `cost_per_${type.slice(0, -1)}_type_` + k.slice(type.length + 1);
          addCostPerItem(costName, item);
        }
      });
    });

    // Other cost_per fields
    Object.entries(schemaDict).forEach(([k, item]) => {
      if (k.startsWith('cost_per_') && !item.formula) {
        let name = k.slice(9);
        if (name === 'outbound_click_outbound_click') {
          name = 'outbound_clicks_outbound_click';
        }
        if (name === 'unique_outbound_click_outbound_click') {
          name = 'unique_outbound_clicks_outbound_click';
        }
        if (name === 'thruplay_video_view') {
          name = 'video_thruplay_watched_actions_video_view';
        }
        if (name === '10_sec_video_view_video_view') {
          name = 'video_10_sec_watched_actions_video_view';
        }

        const nameS = name + 's';

        let otherItem = null;
        if (name in schemaDict) {
          otherItem = schemaDict[name];
        } else if (nameS in schemaDict) {
          otherItem = schemaDict[nameS];
        } else {
          console.info("Couldn't find a match for", k, name);
        }

        if (otherItem) {
          addCostPerItem(k, otherItem);
        }
      }
    });

    // add UTM dependencies - for fixing UTM variables in formatReportData #2651
    utmFields.forEach(f => {
      if (schemaDict[f]) {
        schemaDict[f].dependencies = Object.values(utmVariableMapping);
      }
    });

    // for creatives that not contain image_hash - use image url value in formatReportData #2786
    if (schemaDict['image_url']) {
      schemaDict['image_url'].dependencies = ['image_url_old'];
    }

    const newSchema = Object.values(schemaDict);
    this.fixSchemaCurrency(newSchema, req);

    return newSchema;
  }

  async asyncReportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: FacebookAdsReportDataConfig,
    reportInfo: any,
    reportStatus: any
  ) {
    const limit = (config.page ? config.page.limit || null : null) || 1000;
    const after = config.page ? config.page.after || undefined : undefined;

    const req = await this.provider.asyncReportData(account, dateRange, config, reportInfo, reportStatus, limit, after);

    switch (config.type) {
      case 'insights':
      case 'campaign_insights':
      case 'account_insights':
        const builtData = req.data
          .map((d: any) => this.buildAdsData(d, 'action_type'))
          .reduce((a, b) => a.concat(b), [])
          .map((datum: any) => {
            const d = new Date(datum.date_start);
            return {
              date: d,
              month: toShortISO(d, 'month').replace('-', ''),
              ...datum,
            };
          });

        // Pad data with none existing dates
        builtData.push({date: toShortISO(dateRange.start)});
        builtData.push({date: toShortISO(dateRange.end)});

        return new DataResponse(builtData, req.extras);
      default:
        throw new Error('Must supply valid report type');
    }
  }

  insightsLevel(fields: string[]): string {
    const fieldsPrefixSet = new Set(fields.map(f => f.split('_')[0]));
    for (const level of ['ad', 'adset', 'campaign']) {
      if (fieldsPrefixSet.has(level)) {
        return level;
      }
    }
    if (fieldsPrefixSet.has('objective')) {
      return 'campaign';
    }
    return 'account';
  }

  timeIncrement(fields?: string[]): string {
    if (!fields || fields.indexOf(this.dateColumn) > -1 || fields.indexOf('date_start') > -1) {
      return '1';
    }

    if (fields.indexOf('month') > -1) {
      return 'monthly';
    }

    return '';
  }

  creativeUTMParams(d: any): void {
    // Do UTM Params
    const allParams = [];
    d.destination_url = d.link_url; // trying to figure out the destination URL

    // For sponsored posts
    if (d.asset_feed_spec) {
      if (d.asset_feed_spec.link_urls) {
        d.asset_feed_spec.link_urls.forEach(({website_url}: any) => {
          if (website_url) {
            d.destination_url = d.destination_url || website_url;

            d.website_url = (d.website_url ? d.website_url + ', ' : '') + website_url;
            allParams.push(new url.URLSearchParams(url.parse(website_url).query as string));
          }
        });
      }
      delete d.asset_feed_spec;
    }

    // For Instagram stories
    if (d.object_story_spec) {
      const linkData = d.object_story_spec.link_data;
      if (linkData) {
        if (linkData.child_attachments) {
          linkData.child_attachments.forEach(({link}: any) => {
            if (link) {
              d.destination_url = d.destination_url || link; // if not defined yet update with this value

              d.child_attachments = (d.child_attachments ? d.child_attachments + ', ' : '') + link;
              allParams.push(new url.URLSearchParams(url.parse(link).query as string));
            }
          });
        }
        if (linkData.link) {
          d.destination_url = d.destination_url || linkData.link;

          d.story_link = (d.story_link ? d.story_link + ', ' : '') + linkData.link;
          allParams.push(new url.URLSearchParams(url.parse(linkData.link).query as string));
        }
      }
      if (
        d.object_story_spec.video_data &&
        d.object_story_spec.video_data.call_to_action &&
        d.object_story_spec.video_data.call_to_action.value
      ) {
        const link = d.object_story_spec.video_data.call_to_action.value.link;
        if (link) {
          d.destination_url = d.destination_url || link;

          d.story_video_link = link;
          allParams.push(new url.URLSearchParams(url.parse(link).query as string));
        }
      }
      delete d.object_story_spec;
    }

    // For URL Tags
    if (d.url_tags) {
      allParams.push(new url.URLSearchParams(d.url_tags));
    }

    d.utm = this.provider.urlParamsUTM(allParams);
    return d.utm;
  }

  async getPixels(account: string, token: Token, fields: string[] = []) {
    // TODO make this method synchronous
    const res = await this.provider.request(account + '/adspixels', token, fields);
    return res.data;
  }

  getActionBreakdowns(config: FacebookAdsReportDataConfig): string[] {
    return config.fields ? config.fields.filter(f => availableActionBreakdowns.has(f)) : [];
  }

  async reportData(
    account: FacebookAccount,
    dateRange: DateRange,
    config: FacebookAdsReportDataConfig
  ): Promise<DataResponse> {
    let start = dateRange.start;
    const end = dateRange.end;

    const limit = (config.page ? config.page.limit : null) || (config.type === 'adsets' ? 100 : 500);
    const after = config.page ? config.page.after || undefined : undefined;

    let pixels, fields, level, earliest;
    switch (config.type) {
      case 'insights': // ad/adset level (for sure no aggregation across attribution settings)
      case 'campaign_insights':
      case 'account_insights':
        // (#3018) The start date of the time range cannot be beyond 37 months from the current date
        earliest = new Date(new Date().getTime() - 37 * monthTime);
        if (start < earliest) {
          start = earliest;
        }
        if (start > end) {
          return new DataResponse([{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}]);
        }

        if (config.fields && (config.fields.indexOf('custom') > -1 || config.fields.indexOf('results') > -1)) {
          config.fields.push('actions');
          config.fields.push('action_values');
          config.fields.push('unique_actions');
        }

        // Ask for attribution windows if not "none"
        // const windows = config.action_attribution_windows === 'none' ? [] :
        //   ['1d_click', '7d_click', '28d_click', '1d_view', '7d_view', '28d_view'];

        console.log('insightsFields', config.fields);

        fields = subsetFields(insightsFields, config.fields);

        const fieldsLiveBreakdowns = subsetFields(liveBreakdowns, config.fields);
        const breakdowns = config.fields
          ? config.fields.filter(f => availableBreakdowns.has(f)).concat(fieldsLiveBreakdowns)
          : [];
        // Breakdown constraint.
        if (breakdowns.indexOf('platform_position') > -1 && breakdowns.indexOf('publisher_platform') === -1) {
          breakdowns.push('publisher_platform');
        }

        const actionBreakdowns = this.getActionBreakdowns(config);
        // Breakdown constraint.
        if (actionBreakdowns.length > 0 && actionBreakdowns.indexOf('action_type') === -1) {
          actionBreakdowns.push('action_type');
        }

        switch (config.type) {
          case 'insights':
            level = this.insightsLevel(config.fields || fields);
            break;
          case 'campaign_insights':
            level = 'campaign';
            break;
          case 'account_insights':
            level = 'account';
            break;
        }

        const reqParams: Dictionary = {
          // action_attribution_windows: windows, // removed because it affect the reporting #2737
          level,
          time_increment: this.timeIncrement(config.fields || fields),
          time_range: {
            since: toShortISO(start),
            until: toShortISO(end),
          },
          breakdowns: breakdowns.join(','),
          action_breakdowns: actionBreakdowns.join(','),
        };

        if (config.action_attribution_setting === 'account') {
          reqParams.use_account_attribution_setting = 'true';
        } else {
          reqParams.use_unified_attribution_setting = 'true'; // Get the data the way the user sees it in the UI
        }

        const req = await this.provider.asyncRequest(config.account + '/insights', account.token, fields, reqParams);

        return new AsyncDataResponse(req);

      case 'creatives':
        fields = subsetFields(creativesFields, config.fields);
        const creatives = await this.provider.request(
          config.account + '/adcreatives',
          account.token,
          fields,
          {limit},
          false,
          after
        );
        const creativesData = creatives.data.map((d: any) => {
          if (d.id) {
            d.creative_id = d.id;
            delete d.id;
          }

          // For sponsored posts
          if (d.asset_feed_spec) {
            // #2182
            d.title = d.title
              ? d.title
              : d.asset_feed_spec.titles
              ? d.asset_feed_spec.titles[0]
                ? d.asset_feed_spec.titles[0].text
                : undefined
              : undefined;
            d.body = d.body
              ? d.body
              : d.asset_feed_spec.bodies
              ? d.asset_feed_spec.bodies[0]
                ? d.asset_feed_spec.bodies[0].text
                : undefined
              : undefined;
          }

          // figure out creative image hash
          if (!d.image_hash) {
            // #2347 and #2323
            if (d.object_story_spec) {
              if (d.object_story_spec.video_data) {
                d.image_hash = d.object_story_spec.video_data.image_hash;
              } else if (d.object_story_spec.link_data && d.object_story_spec.link_data.child_attachments) {
                d.image_hash = d.object_story_spec.link_data.child_attachments[0].image_hash;
              }
            }

            if (d.asset_feed_spec) {
              if (d.asset_feed_spec.images) {
                d.image_hash = d.asset_feed_spec.images[0].hash;
              }

              if (d.asset_feed_spec.videos) {
                // #2786
                d.image_url_old = d.asset_feed_spec.videos[0].thumbnail_url;
              }
            }
          }

          // add post link
          if (d.effective_object_story_id) {
            // #2443
            const [page, post] = d.effective_object_story_id.split('_');
            d.link_to_post = `https://www.facebook.com/${page}/posts/${post}/`;
          }

          this.creativeUTMParams(d);

          return d;
        });

        return new DataResponse(creativesData, creatives.extras);
      case 'ads':
        fields = subsetFields(adsFields, config.fields);
        let ads;
        try {
          ads = await this.provider.request(
            config.account + '/ads',
            account.token,
            fields,
            {
              effective_status: effectiveStatus,
              limit,
            },
            false,
            after
          );
        } catch (e) {
          // Ads can fail if requesting preview link.
          if (e.message === 'Unsupported request - method type: get' && fields.includes('preview_shareable_link')) {
            // https://github.com/Power-My-Analytics/issues/issues/2401
            // if (limit === 1) { This solution is in comment because it split to a lot of tasks of 1 ad and it never ends
            fields = fields.filter(f => f !== 'preview_shareable_link');
            ads = await this.provider.request(
              config.account + '/ads',
              account.token,
              fields,
              {
                effective_status: effectiveStatus,
                limit,
              },
              false,
              after
            );
            // } else {
            //   // split until got into a single ad that errored with preview_shareable_link
            //   return new DataResponse(
            //     [],
            //     [
            //       new PaginationComplexResponse({
            //         ...config.page,
            //         limit: Math.floor(limit / 2),
            //       }),
            //     ]
            //   );
            // }
          } else {
            throw e;
          }
        }
        const adsData = ads.data.map((d: any) => {
          if (d.id) {
            d.ad_id = d.id;
            delete d.id;
            d.ad_status = d.status;
            delete d.status;
          }
          return d;
        });

        return new DataResponse(adsData, ads.extras);
      case 'adsets':
        fields = subsetFields(adsetsFields.concat(adsetsCurrencyFields), config.fields);
        const adsets = await this.provider.request(
          config.account + '/adsets',
          account.token,
          fields,
          {
            effective_status: effectiveStatus,
            limit,
          },
          false,
          after
        );

        const adsetsData = adsets.data.map((d: any) => {
          if (d.id) {
            d.adset_id = d.id;
            delete d.id;
          }

          // Extract attribution settings
          const clickWindow = d.attribution_spec
            ? d.attribution_spec.find(({event_type}: any) => event_type === 'CLICK_THROUGH')
            : null;
          d.click_attribution = clickWindow ? clickWindow.window_days : 0;
          const viewWindow = d.attribution_spec
            ? d.attribution_spec.find(({event_type}: any) => event_type === 'VIEW_THROUGH')
            : null;
          d.view_attribution = viewWindow ? viewWindow.window_days : 0;
          delete d.attribution_spec;

          // Update fields names
          d.adset_name = d.name;
          delete d.name;

          d.stop_time = d.end_time; // Don't remove end_time, people might be using

          adsetsCurrencyFields.forEach(f => {
            d[`adset_${f}`] = d[f] ? Number(d[f]) / 100 : null;
            delete d[f];
          });

          // This field can be very long
          if (d.promoted_object && d.promoted_object.pixel_rule) {
            delete d.promoted_object.pixel_rule;
          }

          return d;
        });

        return new DataResponse(adsetsData, adsets.extras);
      case 'campaigns':
        fields = subsetFields(campaignsFields.concat(campaignsCurrencyFields), config.fields);
        const campaigns = await this.provider.request(
          config.account + '/campaigns',
          account.token,
          fields,
          {
            effective_status: effectiveStatus,
            limit,
          },
          false,
          after
        );

        const campaignsData = campaigns.data.map((c: any) => {
          c.campaign_id = c.id;
          c.campaign_name = c.name;
          c.campaign_status = c.status;
          delete c.id;
          delete c.name;
          delete c.status;

          campaignsCurrencyFields.forEach(f => (c[f] = c[f] ? Number(c[f]) / 100 : null));

          return c;
        });

        return new DataResponse(campaignsData, campaigns.extras);
      case 'images':
        fields = subsetFields(imagesFields, config.fields);
        const images = await this.provider.request(
          config.account + '/adimages',
          account.token,
          fields,
          {limit},
          false,
          after
        );
        const imagesData = images.data.map((d: any) => ({
          image_hash: d.hash,
          image_url: d.permalink_url,
        }));

        return new DataResponse(imagesData, images.extras);
      case 'pixels_list':
        fields = subsetFields(pixelsFields, config.fields, ['creation_time']);
        pixels = await this.getPixels(config.account, account.token, fields);
        const pixelsListData = pixels.map((p: any) => {
          const id = p.id;
          delete p.id;
          return {pixel_id: id, date: toShortISO(new Date(p.creation_time)), ...p};
        });
        return new DataResponse(pixelsListData);

      case 'pixels_data':
        // TODO Make this async somehow
        const today = new Date();

        earliest = new Date(today.getTime() - weekTime);
        if (start < earliest) {
          start = earliest;
        }
        if (start > end) {
          return new DataResponse([]);
        }

        pixels = await this.getPixels(config.account, account.token);

        const pixelsData: Promise<any>[] = pixels.map(async ({id, name}: any) => {
          const res = await this.provider.request(id + '/stats', account.token, [], {
            aggregation: 'event',
            start_time: Math.floor(start.getTime() / 1000),
            end_time: Math.floor(end.getTime() / 1000),
          });

          return res.data.map((datum: any) => ({
            pixel_id: id,
            name: name,
            date: toShortISO(new Date(datum.start_time)),
            ...this.buildPixelsData(datum, 'value', ['count'], 'count', standardEvents)[0],
          }));
        });

        const data = await Promise.all(pixelsData);
        return new DataResponse(data.reduce((a, b) => a.concat(b), []));
      default:
        throw new Error('Must supply valid report type');
    }
  }

  async formatReportData(data: Dictionary[], account?: FacebookAccount, config?: any) {
    // Filter out padding data
    let filteredData = data.filter(d =>
      Object.keys(d).some(
        k =>
          k !== this.dateColumn &&
          k !== this.configMainKey &&
          k !== 'dataFreshness' &&
          k !== 'action_attribution_setting' &&
          d[k]
      )
    );

    if (filteredData.length === 0) {
      return [];
    }

    // if account report level, returns a single empty row for each account that have no data #2798
    if (account && config && config.type === 'account_insights') {
      const reportedAccounts = new Set(filteredData.map(datum => datum[this.configMainKey]));
      const missingAccounts = [...config.account].filter(a => !reportedAccounts.has(a));
      missingAccounts.forEach(a => {
        const cmk = {[this.configMainKey]: a};
        filteredData.push({
          ...cmk,
          account_name: this.getConfigName(account, cmk),
          spend: 0,
        });
      });
    }

    // Fix UTM variables like {{campaign.name}}
    filteredData = filteredData.map(datum => {
      // Add site source name
      if (datum.publisher_platform) {
        datum.site_source_name = siteSourceName[datum.publisher_platform];
      }

      const utmMapping = {...utmVariableMapping, ...utmVariableMappingFromInsights};
      utmFields
        .filter(field => datum[field])
        .forEach(field => {
          Object.entries(utmMapping).forEach(([k, v]) => {
            const varName = `{{${k}}}`;
            if (datum[field].indexOf(varName) > -1 && v in datum) {
              datum[field] = datum[field].replace(varName, datum[v]);
            }
          });
        });
      return datum;
    });

    // Expand attribution fields
    filteredData = filteredData.map(datum => {
      for (const prefix of Object.keys(attributionFields)) {
        const rawField = prefix + '_raw';
        if (datum[rawField]) {
          const expanded: any = JSON.parse(datum[rawField]);
          Object.entries(expanded).forEach(([key, values]: [string, any]) => {
            const cleanKey = key.replace('offsite_conversion.custom.', '').replace(/\./g, '__');
            const fieldKey = `${prefix}_${cleanKey}`;

            datum[fieldKey] = values.inline || values.value;
          });
        }
      }
      return datum;
    });

    // explicit Attribution Setting value for Support team debug https://github.com/Power-My-Analytics/issues/issues/2506#issuecomment-1028862898
    if ('action_attribution_setting' in filteredData[0] && filteredData[0].action_attribution_setting === null) {
      filteredData.forEach(datum => (datum.action_attribution_setting = 'adset'));
    }

    // use image_url_old for creatives that doesn't have image_hash #2786
    if ('image_url' in filteredData[0]) {
      filteredData.forEach(datum => (datum.image_url = datum.image_url || datum.image_url_old));
    }

    // add account status #2820
    if (account && config && config.fields.includes('account_status')) {
      // build account -> account status dictionary
      const statuses: Dictionary = {};
      const accounts = account.accounts || [];
      accounts.forEach(a => (statuses[a.id] = String(a.account_status)));

      filteredData.forEach(datum => (datum.account_status = accountStatus[statuses[datum[this.configMainKey]]]));
    }

    // validate the data not excited predefined length of fields
    filteredData = filteredData.map(datum => {
      for (const key in lengthLimitedFields) {
        if (key in datum) {
          if (datum[key].length > lengthLimitedFields[key]) {
            console.error(
              `Field "${key}" exceeds the limit (${lengthLimitedFields[key]} characters). Value "${datum[key]}" cropped.`
            );
            datum[key] = datum[key].substring(0, lengthLimitedFields[key]);
          }
        }
      }

      return datum;
    });

    return filteredData;
  }

  queries(account: FacebookAccount): Dictionary<any[]> {
    const accounts = account.accounts || [];

    const tasks: Dictionary<Omit<FacebookAdsReportDataConfig, keyof ReportDataConfig>[]> = {};
    accountReportTypes.forEach(t => (tasks[t] = accounts.map(a => ({account: a.id}))));
    attributionReportTypes.forEach(
      t =>
        (tasks[t] = accounts.map(a => ({
          account: a.id,
          action_attribution_setting: null,
        })))
    );

    // On the account level, also cache account attribution setting
    // tasks.account_insights = tasks.account_insights.concat(accounts.map(a => ({
    //   account: a.id,
    //   action_attribution_setting: 'account'
    // })));

    return tasks;
  }

  private adAccountName(adAccount: any) {
    return (adAccount.business ? adAccount.business.name : adAccount.business_name || '') + ' - ' + adAccount.name;
  }

  private buildAdsData(datum: any, key: string): any[] {
    const results: Dictionary = {};

    Object.keys(datum).forEach(k => {
      const v = datum[k];
      if (Array.isArray(v)) {
        // Store the array as a serialized object
        const rawResults: Dictionary<Dictionary<number>> = {};
        v.forEach(o => {
          const name = o[key];
          // Create object
          const oCopy = {...o};
          delete oCopy[key];

          if (Object.keys(oCopy).length > 0) {
            Object.keys(oCopy).forEach(k => (oCopy[k] = Number(oCopy[k])));
            rawResults[name] = oCopy;
          }
        });
        datum[k + '_raw'] = JSON.stringify(rawResults);

        delete datum[k];
      }
    });

    if ('quality_ranking' in datum) {
      datum.quality_ranking = readableName(datum.quality_ranking);
    }

    const resVal = Object.values(results);
    return resVal.length === 0 ? datum : resVal.map(res => ({...datum, ...res}));
  }

  private buildPixelsData(
    datum: any,
    key: string,
    valKeys: string[],
    fallbackVal: any,
    allowedChildren?: Set<string>,
    allowNoneCustom = false,
    breakdowns: string[] = []
  ): any[] {
    const results: Dictionary = {};
    const indexKey =
      breakdowns.length === 0 ? () => '' : (actionObj: any) => breakdowns.map(b => actionObj[b]).join('_');

    Object.keys(datum).forEach(k => {
      const v = datum[k];
      if (Array.isArray(v)) {
        v.forEach(o => {
          // As per issues #1232, #1448 - no fallback required when attribution data
          let value = valKeys.length === 0 ? Number(o[fallbackVal]) : 0;
          const iKey = indexKey(o);
          if (!(iKey in results)) {
            results[iKey] = {custom: {}};
            breakdowns.forEach(b => (results[iKey][b] = o[b]));
          }

          const relevantVals = valKeys.filter(val => val in o);

          if (relevantVals.length > 0) {
            value = Number(
              relevantVals
                .map(val => o[val])
                .map(Number)
                .reduce((a, b) => a + b, 0)
            );
          }

          if (
            (allowNoneCustom && (o[key].indexOf('custom') === -1 || o[key].indexOf('app_custom_event') > -1)) ||
            (allowedChildren && allowedChildren.has(o[key]))
          ) {
            results[iKey][k + '_' + o[key]] = value;
          } else {
            results[iKey].custom[k + '_' + o[key]] = String(value); // Cast to string purposefully, for JSON
          }
        });
        delete datum[k];
      }
    });

    if ('quality_ranking' in datum) {
      datum.quality_ranking = readableName(datum.quality_ranking);
    }

    const resVal = Object.values(results);
    return resVal.length === 0 ? datum : resVal.map(res => ({...datum, ...res, custom: JSON.stringify(res.custom)}));
  }
}
