import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {FacebookProvider} from '../../provider/facebook.provider';
import {FacebookAdsConnectorConfig} from './config/facebook_ads.config';
import {FacebookAdsConnectorSchema} from './schema/facebook_ads.schema';
import {FacebookAccount} from '../../facebook.account';
import {FacebookAdsAccountInsightsReport} from './reports/account_insights.report';
import {FacebookAdsCampaignInsightsReport} from './reports/campaign_insights.report';
import {FacebookAdsInsightsReport} from './reports/insights.report';
import {FacebookAdsCampaignsReport} from './reports/campaigns.report';
import {FacebookAdsAdsetsReport} from './reports/adsets.report';
import {FacebookAdsPixelsListReport} from './reports/pixels_list.report';
import {FacebookAdsPixelsDataReport} from './reports/pixels_data.report';
import {FacebookAdsCreativesReport} from './reports/creatives.report';
import {FacebookAdsAdsReport} from './reports/ads.report';
import {FacebookAdsImagesReport} from './reports/images.report';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Storage} from '@google-cloud/storage';
import {
  accountStatus,
  attributionFields,
  lengthLimitedFields,
  siteSourceName,
  utmFields,
  utmVariableMapping,
  utmVariableMappingFromInsights,
} from './constants';

export class FacebookAdsConnector extends Connector<FacebookAccount> {
  type = 'facebook_ads';

  provider = new FacebookProvider();
  metadata = new Metadata(this.type, 'Facebook Ads');

  config = new FacebookAdsConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = FacebookAdsConnectorSchema;
  secrets = ['FACEBOOK_CLIENT_SECRET', 'FACEBOOK_APP_ACCESS_TOKEN'];

  reports = [
    new FacebookAdsAccountInsightsReport(),
    new FacebookAdsCampaignInsightsReport(),
    new FacebookAdsInsightsReport(),
    new FacebookAdsCampaignsReport(),
    new FacebookAdsAdsetsReport(),
    new FacebookAdsPixelsListReport(),
    new FacebookAdsPixelsDataReport(),
    new FacebookAdsCreativesReport(),
    new FacebookAdsAdsReport(),
    new FacebookAdsImagesReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1H9nNd4uOXd_nRm42vDjx_v6dwrNRyBTqcZzew0UqMeW8wenviNRT6Wwf',
    deploymentId: 'AKfycbxGg02Gvr4mgqIEGf1sa2eyflhgVSZ_yBvfTqJ0udF7C_oKsrrxBUc',
    templateId: '4d67bdcf-f9e9-4eea-a2a7-365296c21945',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  async formatReportData(data: Dictionary[], account?: FacebookAccount, config?: any) {
    // Filter out padding data
    let filteredData = data.filter(d =>
      Object.keys(d).some(
        k =>
          k !== 'date' &&
          k !== this.config.mainKeys[0] &&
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
      const reportedAccounts = new Set(filteredData.map(datum => datum[this.config.mainKeys[0]]));
      const missingAccounts = [...config.account].filter(a => !reportedAccounts.has(a));
      missingAccounts.forEach(a => {
        const cmk = {[this.config.mainKeys[0]]: a};
        filteredData.push({
          ...cmk,
          account_name: this.config.getName(account, cmk),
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
      accounts.forEach((a: any) => (statuses[a.id] = String(a.account_status)));

      filteredData.forEach(datum => (datum.account_status = accountStatus[statuses[datum[this.config.mainKeys[0]]]]));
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
}
