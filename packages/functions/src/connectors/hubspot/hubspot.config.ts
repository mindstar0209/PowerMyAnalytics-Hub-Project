import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {HubSpotType} from './hubspot.connector';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface HubSpotAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// V3 new app (only 1 redirectUri per app - production)
// https://app.hubspot.com/developer/4707539/application/212478
// under morgan.jones@powermyanalytics.com login
export const hubspotAuthenticationConfig: HubSpotAuthenticationConfig = {
  clientId: '62534b8e-ebcb-4783-b51a-642dd8a6dd08',
  clientSecret: '283bf08e-3817-491b-8a8f-9a6c63d12be7',
  tokenHost: 'https://api.hubapi.com/oauth/v1/',
  tokenPath: 'token',
  authorizationHost: 'https://app.hubspot.com/oauth/',
  authorizationPath: 'authorize',
  // Warning When changing scopes you must update it also in the UI app settings, or it will break our authorization flow
  authScope: 'crm.schemas.deals.read crm.objects.owners.read crm.objects.companies.read crm.lists.read crm.objects.deals.read crm.schemas.contacts.read crm.objects.contacts.read crm.schemas.companies.read content business-intelligence forms',
  apiUrl: 'https://api.hubapi.com/'
};

export const HubspotPropertiesTypes: TypedDictionary<HubSpotType, string> = {
  contacts: 'v1',
  deals: 'v1',
  companies: 'v1',
  tickets: 'v2'
};

export const HubspotPropertiesIdPref: TypedDictionary<HubSpotType, string> = {
  contacts: '',
  deals: 'deal_',
  tickets: 'ticket_',
  line_items: 'line_item_'
};

export const HubspotPropertiesSearchLastModifiedDate: TypedDictionary<HubSpotType, string> = {
  contacts: 'lastmodifieddate',
  companies: 'hs_lastmodifieddate',
  deals: 'hs_lastmodifieddate',
  tickets: 'hs_lastmodifieddate',
  line_items: 'hs_lastmodifieddate'
};

// TODO When using all fields - FATAL ERROR: CALL_AND_RETRY_LAST Allocation failed - JavaScript heap out of memory
export const HubSpotDefaultProperties: TypedDictionary<HubSpotType, string[]> = {
  contacts: ['hs_object_id', 'createdate', 'lastmodifieddate', 'firstname', 'lastname', 'email', 'mobilephone', 'hubspot_owner_id', 'lifecyclestage', 'hs_email_delivered', 'hs_email_open', 'hs_email_click', 'hs_email_bounce', 'country', 'state', 'city', 'ip_country', 'ip_city', 'ip_state', 'hs_analytics_source', 'hs_analytics_source_data_1', 'hs_analytics_source_data_2', 'hs_lead_status', 'hs_lifecyclestage_lead_date', 'hs_lifecyclestage_marketingqualifiedlead_date', 'hs_lifecyclestage_opportunity_date', 'hs_lifecyclestage_salesqualifiedlead_date', 'hs_lifecyclestage_evangelist_date', 'hs_lifecyclestage_customer_date', 'hs_lifecyclestage_subscriber_date', 'hs_lifecyclestage_other_date', 'hs_analytics_first_url', 'hubspot_team_id', 'hubspotscore', 'company', 'associatedcompanyid', 'total_revenue', 'hs_persona', 'hs_analytics_num_page_views', 'num_conversion_events', 'first_conversion_event_name', 'first_conversion_date', 'recent_conversion_event_name', 'recent_conversion_date', 'notes_last_contacted', 'hs_latest_source', 'annualrevenue'],
  companies: ['hs_object_id', 'createdate', 'hs_lastmodifieddate', 'name', 'hubspot_owner_id', 'lifecyclestage', 'country', 'state', 'hs_analytics_source', 'hs_analytics_source_data_1', 'hs_analytics_source_data_2', 'hs_lead_status', 'hubspot_team_id', 'hubspotscore', 'total_revenue'],
  deals: ['hs_object_id', 'createdate', 'hs_createdate', 'hs_lastmodifieddate', 'hs_manual_forecast_category', 'hs_forecast_probability', 'hs_forecast_amount', 'hubspot_owner_id', 'pipeline', 'dealstage', 'amount', 'deal_currency_code', 'amount_in_home_currency', 'dealname', 'closedate', 'hs_analytics_source', 'hs_analytics_source_data_1', 'hs_analytics_source_data_2', 'hs_campaign', 'hs_closed_amount', 'hs_closed_amount_in_home_currency', 'dealtype', 'description', 'hubspot_team_id', 'hs_is_closed', 'closed_won_reason', 'closed_lost_reason', 'num_notes'],
  tickets: ['hs_object_id', 'createdate', 'hs_createdate', 'hs_lastmodifieddate', 'closed_date', 'hubspot_owner_id', 'source_type', 'hubspot_team_id', 'hs_pipeline', 'hs_pipeline_stage', 'hs_ticket_category', 'hs_ticket_priority', 'hs_num_times_contacted', 'hubspot_owner_assigneddate', 'time_to_close', 'time_to_first_agent_reply', 'num_contacted_notes', 'content', 'subject', 'hs_resolution', 'hs_feedback_last_ces_rating', 'hs_feedback_last_ces_follow_up', 'hs_lastcontacted'],
  line_items: ['hs_object_id', 'createdate', 'hs_createdate', 'hs_recurring_billing_end_date', 'hs_recurring_billing_start_date', 'hs_lastmodifieddate', 'amount', 'description', 'discount', 'hs_acv', 'hs_discount_percentage', 'hs_images', 'hs_line_item_currency_code', 'hs_pre_discount_amount', 'hs_product_id', 'hs_sku', 'hs_tcv', 'hs_total_discount', 'hs_url', 'name', 'price', 'quantity', 'tax']
};


export const HubspotRoundingFields: string[] = [
  'hs_closed_amount_in_home_currency',
  'amount_in_home_currency'
];

export const HubSpotTrafficSource: Dictionary = {
  'OFFLINE': 'Offline',
  'ORGANIC_SEARCH': 'Organic search',
  'PAID_SOCIAL': 'Paid social',
  'DIRECT_TRAFFIC': 'Direct traffic',
  'PAID_SEARCH': 'Paid search',
  'REFERRALS': 'Referrals',
  'EMAIL_MARKETING': 'Email marketing',
  'OTHER_CAMPAIGNS': 'Other campaigns',
  'SOCIAL_MEDIA': 'Social media'
};

export const HubSpotForecastCategory: Dictionary = {
  'OMIT': 'Not forecasted',
  'MOST_LIKELY': 'Forecasted',
  'PIPELINE': 'Pipeline',
  'CLOSED': 'Closed won'
};
