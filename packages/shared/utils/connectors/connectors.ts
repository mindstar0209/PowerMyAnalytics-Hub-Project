
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

// Google connectors available in the hub
export const connectorsGoogle = ['google_ads', 'google_mybusiness', 'google_analytics', 'google_analytics4', 'google_searchconsole', 'google_youtube'];

// Connectors which should not be backfilled
export const connectorsNotBackfillable = ['google_analytics', 'google_analytics4', 'sql'];

// Supermetrics schema
const connectorsSupermetricUrl = 'https://api.supermetrics.com/docs/data_source/fields?data_source_id=';

// Map PMA connector codes to Supermetrics connector codes
const connectorsSupermetricsMap: Dictionary<string> = {
  'adroll': 'ADR', // Adroll
  'criteo': 'CRI', // Criteo
  'facebook_pages': 'FB', // 'Facebook Insights'
  'facebook_ads': 'FA', // 'Facebook Ads'
    'Facebook Billing Data': 'FBBM',
    'Facebook Political Ads': 'FBAL',
    'Facebook Public Data': 'FBPD',
  'facebook_instagram': 'IGI', // 'Instagram Insights'
    'Instagram Public Data': 'IGPD2',
  'linkedin_ads': 'LIA', // 'LinkedIn Ads'
  'linkedin_companies': 'LIP', // 'LinkedIn Pages'
  'google_ads': 'AW', // 'Google Ads'
  'google_analytics': 'GA', // 'Google Analytics'
  'google_analytics4': 'GAWA', // 'Google Analytics 4'
  'google_ad_manager': 'DFP', // 'Google Ad Manager'
  'google_search_ads_360': 'DFS', // 'Google Search Ads 360'
  'google_display_and_video_360': 'DBM', // 'Google Display &amp; Video 360'
  'google_campaign_manager': 'DFA', // 'Google Campaign Manager 360'
  'google_mybusiness': 'GMB', // 'Google My Business'
  'google_searchconsole': 'GW', // 'Google Search Console'
  'google_youtube': 'YT', // 'YouTube'
    'Google AdSense': 'ADM',
    'Google Play Reviews': 'WGPR',
    'Google Sheets': 'GSCC',
    'Google Trends': 'GW',
    'Harvest': 'HARV',
  'hubspot': 'HS', // 'HubSpot'
    'Klaviyo': 'KLAV',
    'LiveIntent': 'LIVI',
  'mailchimp': 'MC', // 'Mailchimp'
    'Microsoft Advertising': 'AC',
    'Moz': 'MZ',
    'Newsletter2Go': 'N2GO',
    'Omnisend': 'OMNSD',
    'Optimizely': 'OPT',
  'outbrain': 'OBA', // 'Outbrain Amplify'
    'Pardot': 'SFP',
  'pinterest_ads': 'PIA', // 'Pinterest Ads'
    'Pinterest Organic': 'PIO',
    'Pinterest Public Data': 'PIPD',
  'quora': 'QA', // 'Quora Ads'
    'Readpeak': 'READP',
    'Reddit Public Data': 'RDPD',
    'Salesforce': 'SF',
    'Salesforce Marketing Cloud': 'SFMC',
    'Searchmetrics': 'SME',
    'Semrush Analytics': 'SR',
    'Semrush Projects': 'SR',
    'Sendinblue': 'SIB',
    'Simplesat': 'SMPS',
  'shopify': 'SHP', // 'Shopify'
    'Slack': 'SLACK',
    'Spotify Ads': 'SPA',
    'Smarp': 'SMARP',
  'snapchat': 'SCM', // 'Snapchat Marketing'
    'StackAdapt': 'STAC',
  'stripe': 'ST', // 'Stripe'
  'taboola': 'TBL', // 'Taboola'
    'The Trade Desk': 'TTD',
  'tiktok': 'TIK', // 'TikTok Ads'
    'Tripadvisor Reviews': 'WTRIP',
    'Tumblr Public Data': 'TBPD',
  'twitter_analytics': 'TA', // 'Twitter Ads'
    'Twitter Premium': 'TWE',
    'Twitter Public Data': 'TWPD',
    'Vimeo Public Data': 'VMPD',
    'VKontakte Public Data': 'VKPD',
    'Yahoo DSP': 'VDSP',
  'yahoo_gemini': 'YG', // 'Yahoo Native Ads'
    'Yandex.Direct': 'YAD',
    'Yandex.Metrica': 'YAM',
    'Yelp Reviews': 'WYELP'
};

export function getCompetitorConnectorUrl(competitor: string, connector: string) {
  let url;

  if (competitor === 'supermetrics' && connector in connectorsSupermetricsMap) {
    url = connectorsSupermetricUrl + connectorsSupermetricsMap[connector];
  }

  return url;
}

export function getCompetitorConnectorFields(competitor: string, response: any) {
  // Return array of competitor schema fields, ensuring each field has properties 'name', 'label' and 'description'
  let schemaFields = [];

  if (competitor === 'supermetrics' && 'data' in response) {
    // console.log('Supermetrics schema:', response.data.fields);

    schemaFields = response.data.fields.map((f: any) => ({
      name: f.name,
      label: f.label,
      description: f.description
    }));
  }

  return schemaFields;
}
