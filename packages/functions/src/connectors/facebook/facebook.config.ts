import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {FacebookPagesType} from './facebook_pages.connector';


export interface FacebookAuthenticationConfig extends GrantAuthenticationConfig {
  appAccessToken: string; // https://developers.facebook.com/docs/facebook-login/guides/access-tokens#apptokens
  apiUrl: string;
}

// https://developers.facebook.com/apps/1459933777609153/fb-login/settings/?business_id=230009764132409
export const facebookAuthenticationConfig: FacebookAuthenticationConfig = {
  clientId: '1459933777609153',
  clientSecret: 'a6be4a19730bdf78285f0bebc0a8298a',
  tokenHost: 'https://graph.facebook.com/',
  tokenPath: 'v13.0/oauth/access_token',
  authorizationHost: 'https://www.facebook.com/v13.0/',
  authorizationPath: 'dialog/oauth',
  authScope: [
    'email',
    'ads_management',
    'ads_read',
    'business_management',
    'instagram_basic',
    'instagram_manage_insights',
    'leads_retrieval',
    'read_insights',
    'pages_read_engagement',
    'pages_read_user_content',
    'pages_show_list'
  ],
  appAccessToken: '1459933777609153|ZqaLanxl5aZSk_6ZRBIOjVD_0pw',
  apiUrl: 'https://graph.facebook.com/v13.0/'
};


// For facebook ads
export const accountStatus: Dictionary = {
  '1': 'ACTIVE',
  '2': 'DISABLED',
  '3': 'UNSETTLED',
  '7': 'PENDING_RISK_REVIEW',
  '8': 'PENDING_SETTLEMENT',
  '9': 'IN_GRACE_PERIOD',
  '100': 'PENDING_CLOSURE',
  '101': 'CLOSED',
  '201': 'ANY_ACTIVE',
  '202': 'ANY_CLOSED'
};

export const insightsFields = ['campaign_id', 'adset_id', 'date_start', 'impressions', 'spend', 'reach', 'frequency', 'objective', 'actions', 'action_values', 'conversions', 'conversion_values', 'account_currency', 'account_id', 'account_name', 'ad_id', 'ad_name', 'buying_type', 'canvas_avg_view_percent', 'canvas_avg_view_time', 'clicks', 'cost_per_estimated_ad_recallers', 'cost_per_inline_link_click', 'cost_per_inline_post_engagement', 'cost_per_outbound_click', 'cost_per_thruplay', 'cost_per_unique_click', 'cost_per_unique_inline_link_click', 'cost_per_unique_outbound_click', 'cpc', 'cpm', 'cpp', 'ctr', 'date_stop', 'estimated_ad_recall_rate', 'estimated_ad_recallers', 'inline_link_click_ctr', 'inline_link_clicks', 'inline_post_engagement', 'mobile_app_purchase_roas', 'outbound_clicks', 'outbound_clicks_ctr', 'social_spend', 'unique_actions', 'unique_clicks', 'unique_ctr', 'unique_inline_link_click_ctr', 'unique_inline_link_clicks', 'unique_link_clicks_ctr', 'unique_outbound_clicks', 'unique_outbound_clicks_ctr', 'video_30_sec_watched_actions', 'video_avg_time_watched_actions', 'video_p100_watched_actions', 'video_p25_watched_actions', 'video_p50_watched_actions', 'video_p75_watched_actions', 'video_p95_watched_actions', 'video_play_actions', 'video_thruplay_watched_actions', 'website_ctr', 'website_purchase_roas', 'quality_ranking'];
export const pixelsFields = ['name', 'creation_time', 'creator', 'enable_automatic_matching', 'id', 'last_fired_time', 'can_proxy'];
export const creativesFields = ['name', 'title', 'body', 'object_type', 'object_url', 'status', 'object_id', 'object_story_id', 'effective_object_story_id', 'url_tags', 'link_url', 'call_to_action_type', 'image_hash', 'template_url', 'applink_treatment', 'instagram_story_id', 'instagram_actor_id', 'thumbnail_url', 'adlabels', 'asset_feed_spec', 'object_story_spec', 'actor_id'];
export const adsFields = ['status', 'creative', 'adset_id', 'preview_shareable_link', 'bid_amount', 'created_time', 'name'];
export const adsetsFields = ['created_time', 'campaign', 'account_id', 'adlabels', 'adset_schedule', 'bid_adjustments', 'bid_strategy', 'campaign_id', 'configured_status', 'creative_sequence', 'daily_min_spend_target', 'daily_spend_cap', 'destination_type', 'effective_status', 'end_time', 'frequency_control_specs', 'id', 'instagram_actor_id', 'is_dynamic_creative', 'learning_stage_info', 'lifetime_imps', 'lifetime_min_spend_target', 'lifetime_spend_cap', 'multi_optimization_goal_weight', 'name', 'pacing_type', 'recurring_budget_semantics', 'source_adset', 'start_time', 'status', 'time_based_ad_rotation_id_blocks', 'time_based_ad_rotation_intervals', 'updated_time', 'use_new_app_click', 'attribution_spec'];
export const adsetsCurrencyFields = ['budget_remaining', 'daily_budget', 'lifetime_budget', 'bid_amount'];
export const campaignsFields = ['created_time', 'adlabels', 'bid_strategy', 'buying_type', 'effective_status', 'name', 'id', 'objective', 'start_time', 'status', 'stop_time', 'updated_time', 'is_skadnetwork_attribution'];
export const campaignsCurrencyFields = ['budget_remaining', 'daily_budget', 'lifetime_budget'];
export const imagesFields = ['hash', 'permalink_url'];

export const attributionFields = {
  'actions': [
    {'key': 'add_payment_info', 'label': 'Adds of Payment Info'},
    {'key': 'add_to_cart', 'label': 'Adds to Cart'},
    {'key': 'add_to_wishlist', 'label': 'Adds to Wishlist'},
    {'key': 'app_custom_event.fb_mobile_activate_app', 'label': 'App Activations'},
    {'key': 'app_custom_event.fb_mobile_add_payment_info', 'label': 'Mobile App Adds of Payment Info'},
    {'key': 'app_custom_event.fb_mobile_add_to_cart', 'label': 'Mobile App Adds to Cart'},
    {'key': 'app_custom_event.fb_mobile_add_to_wishlist', 'label': 'Mobile App Adds to Wishlist'},
    {'key': 'app_custom_event.fb_mobile_complete_registration', 'label': 'Mobile App Registrations Completed'},
    {'key': 'app_custom_event.fb_mobile_content_view', 'label': 'Mobile App Content Views'},
    {'key': 'app_custom_event.fb_mobile_initiated_checkout', 'label': 'Mobile App Checkouts Initiated'},
    {'key': 'app_custom_event.fb_mobile_level_achieved', 'label': 'Mobile App Levels Achieved'},
    {'key': 'app_custom_event.fb_mobile_purchase', 'label': 'Mobile App Purchases'},
    {'key': 'app_custom_event.fb_mobile_search', 'label': 'Mobile App Searches'},
    {'key': 'app_custom_event.fb_mobile_tutorial_completion', 'label': 'Mobile App Tutorials Completed'},
    {'key': 'app_custom_event.other', 'label': 'Mobile App Custom Events'},
    {'key': 'checkin', 'label': 'Check-Ins'},
    {'key': 'comment', 'label': 'Post Comments'},
    {'key': 'complete_registration', 'label': 'Registrations Completed'},
    {'key': 'initiate_checkout', 'label': 'Checkouts Initiated'},
    {'key': 'landing_page_view', 'label': 'Landing Page Views'},
    {'key': 'lead', 'label': 'Leads'},
    {'key': 'like', 'label': 'Page Likes'},
    {'key': 'link_click', 'label': 'Link Clicks'},
    {'key': 'mobile_app_install', 'label': 'Mobile App Installs'},
    {'key': 'offline_conversion.add_to_wishlist', 'label': 'Offline Adds to Wishlist'},
    {'key': 'offline_conversion.complete_registration', 'label': 'Offline Registrations Completed'},
    {'key': 'offline_conversion.initiate_checkout', 'label': 'Offline Checkouts Initiated'},
    {'key': 'offline_conversion.lead', 'label': 'Offline Leads'},
    {'key': 'offline_conversion.other', 'label': 'Offline Other Conversions'},
    {'key': 'offline_conversion.purchase', 'label': 'Offline Purchases'},
    {'key': 'offsite_conversion.fb_pixel_add_payment_info', 'label': 'Website Adds of Payment Info'},
    {'key': 'offsite_conversion.fb_pixel_add_to_cart', 'label': 'Website Adds to Cart'},
    {'key': 'offsite_conversion.fb_pixel_add_to_wishlist', 'label': 'Website Adds to Wishlist'},
    {'key': 'offsite_conversion.fb_pixel_complete_registration', 'label': 'Website Registrations Completed'},
    {'key': 'offsite_conversion.fb_pixel_custom', 'label': 'Website Products Customized'},
    {'key': 'offsite_conversion.fb_pixel_initiate_checkout', 'label': 'Website Checkouts Initiated'},
    {'key': 'offsite_conversion.fb_pixel_lead', 'label': 'Website Leads'},
    {'key': 'offsite_conversion.fb_pixel_purchase', 'label': 'Website Purchases'},
    {'key': 'offsite_conversion.fb_pixel_search', 'label': 'Website Searches'},
    {'key': 'offsite_conversion.fb_pixel_view_content', 'label': 'Website Content Views'},
    {'key': 'omni_app_install', 'label': 'Omni App Installs'},
    {'key': 'onsite_conversion.add_to_cart', 'label': 'On-Facebook Add to Cart'},
    {'key': 'onsite_conversion.add_to_wishlist', 'label': 'On-Facebook Adds to Wishlist'},
    {'key': 'onsite_conversion.find_location', 'label': 'On-Facebook Location Searches'},
    {'key': 'onsite_conversion.flow_complete', 'label': 'On-Facebook Workflow Completions'},
    {'key': 'onsite_conversion.initiate_checkout', 'label': 'On-Facebook Checkouts Initiated'},
    {'key': 'onsite_conversion.lead_grouped', 'label': 'On-Facebook Leads'},
    {'key': 'onsite_conversion.messaging_block', 'label': 'Blocked Messaging Connections'},
    {'key': 'onsite_conversion.messaging_conversation_started_7d', 'label': 'New Messaging Connections'},
    {'key': 'onsite_conversion.post_save', 'label': 'Post Saves'},
    {'key': 'onsite_conversion.purchase', 'label': 'On-Facebook Purchases'},
    {'key': 'onsite_conversion.submit_application', 'label': 'On-Facebook Applications Submitted'},
    {'key': 'onsite_conversion.view_content', 'label': 'On-Facebook View Content'},
    {'key': 'page_engagement', 'label': 'Page Engagement'},
    {'key': 'photo_view', 'label': 'Photo Views'},
    {'key': 'post', 'label': 'Post Shares'},
    {'key': 'post_engagement', 'label': 'Post Engagement'},
    {'key': 'post_reaction', 'label': 'Post Reactions'},
    {'key': 'purchase', 'label': 'Purchases'},
    {'key': 'rsvp', 'label': 'Event Responses'},
    {'key': 'search', 'label': 'Searches'},
    {'key': 'video_view', 'label': '3-Second Video Plays'},
    {'key': 'view_content', 'label': 'Content Views'},
    {'key': 'omni_view_content', 'label': 'Omni Content Views'},
    {'key': 'omni_add_to_cart', 'label': 'Omni Adds to Cart'},
    {'key': 'omni_initiated_checkout', 'label': 'Omni Checkouts Initiated'},
    {'key': 'omni_purchase', 'label': 'Omni Purchases'},
    {'key': 'omni_complete_registration', 'label': 'Omni Registrations Completed'},
    {'key': 'leadgen_grouped', 'label': 'DEPRECATED - Lead Gen Grouped'},
    {'key': 'omni_search', 'label': 'Omni Searches'},
    {'key': 'interactive_component_tap', 'label': 'DEPRECATED - Interactive Component Taps'},
    {'key': 'onsite_conversion.messaging_first_reply', 'label': 'DEPRECATED - On-Facebook Messaging First Reply'},
    {'key': 'onsite_conversion.lead', 'label': 'DEPRECATED - On-Facebook Leads'},
    {'key': 'onsite_conversion.click_to_call', 'label': 'DEPRECATED - On-Facebook Clicks to Call'},
    {
      'key': 'click_to_call_call_confirm',
      'label': 'Estimated Call Confirmation Clicks',
      'description': 'The estimated number of people who clicked the call button on a call confirmation dialogue after an ad with a call destination is clicked.'
    },
    {'key': 'omni_custom', 'label': 'DEPRECATED - Products Customized'},
    {'key': 'omni_activate_app', 'label': 'DEPRECATED - App Activations'},
  ],
  'action_values': [
    {'key': 'add_payment_info', 'label': 'Adds of Payment Info Conversion Value'},
    {'key': 'add_to_cart', 'label': 'Adds to Cart Conversion Value'},
    {'key': 'add_to_wishlist', 'label': 'Adds to Wishlist Conversion Value'},
    {'key': 'app_custom_event.fb_mobile_add_to_cart', 'label': 'Mobile App Adds to Cart Conversion Value'},
    {'key': 'app_custom_event.fb_mobile_add_to_wishlist', 'label': 'Mobile App Adds to Wishlist Conversion Value'},
    {'key': 'app_custom_event.fb_mobile_content_view', 'label': 'Mobile App Content Views Conversion Value'},
    {
      'key': 'app_custom_event.fb_mobile_initiated_checkout',
      'label': 'Mobile App Checkouts Initiated Conversion Value'
    },
    {'key': 'app_custom_event.fb_mobile_purchase', 'label': 'Mobile App Purchases Conversion Value'},
    {'key': 'app_custom_event.other', 'label': 'Mobile App Customize Product Conversion Value'},
    {'key': 'complete_registration', 'label': 'Registrations Completed Conversion Value'},
    {'key': 'initiate_checkout', 'label': 'Checkouts Initiated Conversion Value'},
    {'key': 'lead', 'label': 'Leads Conversion Value'},
    {'key': 'offline_conversion.complete_registration', 'label': 'Offline Registrations Completed Conversion Value'},
    {'key': 'offline_conversion.initiate_checkout', 'label': 'Offline Checkouts Initiated Conversion Value'},
    {'key': 'offline_conversion.lead', 'label': 'Offline Leads Conversion Value'},
    {'key': 'offline_conversion.other', 'label': 'Offline Other Conversion Value'},
    {'key': 'offline_conversion.purchase', 'label': 'Offline Purchases Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_add_payment_info', 'label': 'Website Adds of Payment Info Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_add_to_cart', 'label': 'Website Adds to Cart Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_add_to_wishlist', 'label': 'Website Adds to Wishlist Conversion Value'},
    {
      'key': 'offsite_conversion.fb_pixel_complete_registration',
      'label': 'Website Registrations Completed Conversion Value'
    },
    {'key': 'offsite_conversion.fb_pixel_custom', 'label': 'Website Customize Product Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_initiate_checkout', 'label': 'Website Checkouts Initiated Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_lead', 'label': 'Website Leads Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_purchase', 'label': 'Website Purchases Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_search', 'label': 'Website Searches Conversion Value'},
    {'key': 'offsite_conversion.fb_pixel_view_content', 'label': 'Website Content Views Conversion Value'},
    {'key': 'omni_view_content', 'label': 'Content Views Conversion Value'},
    {'key': 'onsite_conversion.find_location', 'label': 'Find Location Conversion Value'},
    {'key': 'onsite_conversion.lead', 'label': 'On-Facebook Leads Conversion Value'},
    {'key': 'onsite_conversion.purchase', 'label': 'On-Facebook Purchase Conversion Value'},
    {'key': 'onsite_conversion.view_content', 'label': 'On-Facebook View Content Conversion Value'},
    {'key': 'purchase', 'label': 'Purchases Conversion Value'},
    {'key': 'search', 'label': 'Searches Conversion Value'},
    {'key': 'omni_add_to_cart', 'label': 'Omni Adds to Cart Conversion Value'},
    {'key': 'omni_purchase', 'label': 'Omni Purchases Conversion Value'},
    {'key': 'omni_initiated_checkout', 'label': 'Omni Checkouts Initiated Conversion Value'},
    {'key': 'omni_complete_registration', 'label': 'Omni Registrations Completed Conversion Value'},
    {'key': 'onsite_conversion.lead_grouped', 'label': 'Omni On-Facebook Lead Grouped Conversion Value'},
    {'key': 'onsite_conversion.click_to_call', 'label': 'Omni On-Facebook Click to Call Conversion Value'},
    {'key': 'omni_search', 'label': 'Omni Searches Conversion Value'},
    {'key': 'omni_custom', 'label': 'Omni Custom Conversion Value'},
  ],
  'unique_actions': [
    {'key': 'add_payment_info', 'label': 'Unique Adds of Payment Info'},
    {'key': 'add_to_cart', 'label': 'Unique Adds to Cart'},
    {'key': 'add_to_wishlist', 'label': 'Unique Adds to Wishlist'},
    {'key': 'app_custom_event.fb_mobile_activate_app', 'label': 'Unique App Activations'},
    {'key': 'app_custom_event.fb_mobile_add_payment_info', 'label': 'Unique Mobile App Adds of Payment Info'},
    {'key': 'app_custom_event.fb_mobile_add_to_cart', 'label': 'Unique Mobile App Adds to Cart'},
    {'key': 'app_custom_event.fb_mobile_add_to_wishlist', 'label': 'Unique Mobile App Adds to Wishlist'},
    {'key': 'app_custom_event.fb_mobile_complete_registration', 'label': 'Unique Mobile App Registrations Completed'},
    {'key': 'app_custom_event.fb_mobile_content_view', 'label': 'Unique Mobile App Content Views'},
    {'key': 'app_custom_event.fb_mobile_initiated_checkout', 'label': 'Unique Mobile App Checkouts Initiated'},
    {'key': 'app_custom_event.fb_mobile_level_achieved', 'label': 'Unique Mobile App Levels Completed'},
    {'key': 'app_custom_event.fb_mobile_purchase', 'label': 'Unique Mobile App Purchases'},
    {'key': 'app_custom_event.fb_mobile_search', 'label': 'Unique Mobile App Searches'},
    {'key': 'app_custom_event.fb_mobile_tutorial_completion', 'label': 'Unique Mobile App Tutorials Completed'},
    {'key': 'checkin', 'label': 'Unique Check-Ins'},
    {'key': 'comment', 'label': 'Unique Post Comments'},
    {'key': 'complete_registration', 'label': 'Unique Registrations Completed'},
    {'key': 'initiate_checkout', 'label': 'Unique Checkouts Initiated'},
    {'key': 'landing_page_view', 'label': 'Unique Landing Page Views'},
    {'key': 'lead', 'label': 'Unique Leads'},
    {'key': 'like', 'label': 'Unique Page Likes'},
    {'key': 'link_click', 'label': 'Unique Link Clicks'},
    {'key': 'mobile_app_install', 'label': 'Unique Mobile App Installs'},
    {'key': 'offline_conversion.complete_registration', 'label': 'Unique Offline Registrations Completed'},
    {'key': 'offline_conversion.lead', 'label': 'Unique Offline Leads'},
    {'key': 'offline_conversion.other', 'label': 'Unique Offline Other Conversions'},
    {'key': 'offline_conversion.purchase', 'label': 'Unique Offline Purchases'},
    {'key': 'offsite_conversion', 'label': 'Unique Website Conversions'},
    {'key': 'offsite_conversion.fb_pixel_add_payment_info', 'label': 'Unique Website Adds of Payment Info'},
    {'key': 'offsite_conversion.fb_pixel_add_to_cart', 'label': 'Unique Website Adds to Cart'},
    {'key': 'offsite_conversion.fb_pixel_add_to_wishlist', 'label': 'Unique Website Adds to Wishlist'},
    {'key': 'offsite_conversion.fb_pixel_complete_registration', 'label': 'Unique Website Registrations Completed'},
    {'key': 'offsite_conversion.fb_pixel_initiate_checkout', 'label': 'Unique Website Checkouts Initiated'},
    {'key': 'offsite_conversion.fb_pixel_lead', 'label': 'Unique Website Leads'},
    {'key': 'offsite_conversion.fb_pixel_purchase', 'label': 'Unique Website Purchases'},
    {'key': 'offsite_conversion.fb_pixel_search', 'label': 'Unique Website Searches'},
    {'key': 'offsite_conversion.fb_pixel_view_content', 'label': 'Unique Website Content Views'},
    {'key': 'omni_purchase', 'label': 'Unique Omni Purchases'},
    {'key': 'onsite_conversion.add_to_cart', 'label': 'Unique On-Facebook Adds to Cart'},
    {'key': 'onsite_conversion.add_to_wishlist', 'label': 'Unique On-Facebook Adds to Wishlist'},
    {'key': 'onsite_conversion.find_location', 'label': 'Unique Location Searches'},
    {'key': 'onsite_conversion.flow_complete', 'label': 'Unique On-Facebook Workflow Completions'},
    {'key': 'onsite_conversion.lead', 'label': 'Unique On-Facebook Leads'},
    {'key': 'onsite_conversion.messaging_block', 'label': 'Unique Blocked Messaging Connections'},
    {'key': 'onsite_conversion.purchase', 'label': 'Unique On-Facebook Purchases'},
    {'key': 'onsite_conversion.view_content', 'label': 'Unique On-Facebook Content Views'},
    {'key': 'page_engagement', 'label': 'Unique Page Engagement'},
    {'key': 'photo_view', 'label': 'Unique Photo Views'},
    {'key': 'post_engagement', 'label': 'Unique Post Engagement'},
    {'key': 'post_reaction', 'label': 'Unique Post Reactions'},
    {'key': 'purchase', 'label': 'Unique Purchases'},
    {'key': 'rsvp', 'label': 'Unique Event Responses'},
    {'key': 'video_view', 'label': 'Unique 3-Second Continuous Video Plays'},
    {'key': 'view_content', 'label': 'Unique Content Views'},
    {'key': 'onsite_conversion.post_save', 'label': 'DEPRECATED - Unique On-Facebook Post Saves'},
    {'key': 'post', 'label': 'DEPRECATED - Unique Posts'},
    {'key': 'omni_add_to_cart', 'label': 'Omni Unique Adds to Cart'},
    {'key': 'omni_view_content', 'label': 'Omni Unique Content Views'},
    {'key': 'omni_initiated_checkout', 'label': 'Omni Unique Checkouts Initiated'},
    {'key': 'offsite_conversion.fb_pixel_custom', 'label': 'DEPRECATED - Unique Website Products Customized'},
    {
      'key': 'onsite_conversion.messaging_conversation_started_7d',
      'label': 'onsite_conversion.messaging_conversation_started_7d'
    },
    {'key': 'onsite_conversion.lead_grouped', 'label': 'DEPRECATED - Unique On-Facebook Leads Grouped'},
    {'key': 'leadgen_grouped', 'label': 'DEPRECATED - Unique Lead Gen Grouped'},
    {'key': 'omni_search', 'label': 'Omni Unique Searches'},
    {'key': 'omni_complete_registration', 'label': 'Omni Unique Registrations Completed'},
    {'key': 'interactive_component_tap', 'label': 'DEPRECATED - Unique Interactive Component Taps'},
    {
      'key': 'onsite_conversion.messaging_first_reply',
      'label': 'DEPRECATED - Unique On-Facebook Messaging First Reply'
    },
    {'key': 'onsite_conversion.submit_application', 'label': 'DEPRECATED - Unique On-Facebook Applications Submitted'},
    {'key': 'onsite_conversion.click_to_call', 'label': 'DEPRECATED - Unique On-Facebook Clicks to Call'},
    {
      'key': 'click_to_call_call_confirm',
      'label': 'Unique Estimated Call Confirmation Clicks',
      'description': 'The estimated number of people who clicked the call button on a call confirmation dialogue after an ad with a call destination is clicked.'
    },
    {'key': 'app_custom_event.other', 'label': 'Unique Mobile App Custom Events (other)'},
    {'key': 'omni_custom', 'label': 'Unique Actions Omni Custom'},
    {'key': 'app_custom_event', 'label': 'Unique Mobile App Custom Events'},
    {'key': 'omni_activate_app', 'label': 'Unique Omni App Activations'},
    {'key': 'omni_app_install', 'label': 'Unique Omni App Installs'},
  ],
  'conversions': [
    {'key': 'ad_click_mobile_app', 'label': 'In-App Ad Clicks'},
    {'key': 'contact_total', 'label': 'Contacts'},
    {'key': 'contact_website', 'label': 'Website Contacts'},
    {'key': 'donate_total', 'label': 'Donations'},
    {'key': 'donate_website', 'label': 'Website Donations'},
    {'key': 'find_location_offline', 'label': 'Offline Find Location Conversion Value'},
    {'key': 'find_location_total', 'label': 'Location Searches'},
    {'key': 'find_location_website', 'label': 'Website Location Searches'},
    {'key': 'schedule_mobile_app', 'label': 'Mobile App Appointments Scheduled'},
    {'key': 'schedule_offline', 'label': 'Offline Appointments Scheduled'},
    {'key': 'schedule_total', 'label': 'Appointments Scheduled'},
    {'key': 'schedule_website', 'label': 'Website Appointments Scheduled'},
    {'key': 'start_trial_mobile_app', 'label': 'Mobile App Trials Started'},
    {'key': 'start_trial_total', 'label': 'Trials Started'},
    {'key': 'start_trial_website', 'label': 'Website Trials Started'},
    {'key': 'submit_application_mobile_app', 'label': 'Mobile App Applications Submitted'},
    {'key': 'submit_application_offline', 'label': 'Offline Applications Submitted'},
    {'key': 'submit_application_total', 'label': 'Applications Submitted'},
    {'key': 'submit_application_website', 'label': 'Website Applications Submitted'},
    {'key': 'subscribe_mobile_app', 'label': 'Mobile App Subscriptions'},
    {'key': 'subscribe_total', 'label': 'Subscriptions'},
    {'key': 'subscribe_website', 'label': 'Website Subscriptions'},
    {'key': 'submit_application_on_facebook', 'label': 'On-Facebook Applications Submitted'},
    {'key': 'submit_application_facebook_page', 'label': 'Applications Submitted (Facebook Page)'},
    {'key': 'find_location_other', 'label': 'DEPRECATED - Find Location Other'},
    {'key': 'customize_product_total', 'label': 'customize_product_total'},
    {'key': 'customize_product_website', 'label': 'customize_product_website'},
  ],
  'cost_per_outbound_click': [
    {'key': 'outbound_click', 'label': 'Cost per Outbound Click'},
  ],
  'cost_per_unique_outbound_click': [
    {'key': 'outbound_click', 'label': 'Cost per Unique Outbound Click'},
  ],
  'outbound_clicks': [
    {'key': 'outbound_click', 'label': 'Outbound Clicks'},
  ],
  'outbound_clicks_ctr': [
    {'key': 'outbound_click', 'label': 'Outbound CTR (Click-Through Rate)'},
  ],
  'unique_outbound_clicks': [
    {'key': 'outbound_click', 'label': 'Unique Outbound Clicks'},
  ],
  'unique_outbound_clicks_ctr': [
    {'key': 'outbound_click', 'label': 'Unique Outbound CTR (Click-Through Rate)'},
  ],
  // 'website_ctr': [ // It is a formula, no need for it
  //   {'key': 'link_click', 'label': 'CTR (Link Click-Through Rate)'},
  // ],
  'cost_per_thruplay': [
    {'key': 'video_view', 'label': 'Cost per ThruPlay'},
  ],
  'video_30_sec_watched_actions': [
    {'key': 'video_view', 'label': 'Video 30 Sec Watched Actions'},
  ],
  'video_avg_time_watched_actions': [
    {'key': 'video_view', 'label': 'Video Average Play Time'},
  ],
  'video_p100_watched_actions': [
    {'key': 'video_view', 'label': 'Video Plays at 100 percent'},
  ],
  'video_p25_watched_actions': [
    {'key': 'video_view', 'label': 'Video Plays at 25 percent'},
  ],
  'video_p50_watched_actions': [
    {'key': 'video_view', 'label': 'Video Plays at 50 percent'},
  ],
  'video_p75_watched_actions': [
    {'key': 'video_view', 'label': 'Video Plays at 75 percent'},
  ],
  'video_p95_watched_actions': [
    {'key': 'video_view', 'label': 'Video Plays at 95 percent'},
  ],
  'video_play_actions': [
    {'key': 'video_view', 'label': 'Video Plays'},
  ],
  'video_thruplay_watched_actions': [
    {'key': 'video_view', 'label': 'ThruPlays'},
  ],
  'website_purchase_roas': [
    {'key': 'offsite_conversion.fb_pixel_purchase', 'label': 'Website Purchase ROAS (Return on Ad Spend)'},
  ],
  'conversion_values': [
    {'key': 'find_location_total', 'label': 'Find Location Conversion Value'},
    {'key': 'find_location_other', 'label': 'DEPRECATED - Find Location Other Conversion Value'},
    {'key': 'subscribe_website', 'label': 'Website Subscribe Conversion Value'},
    {'key': 'subscribe_total', 'label': 'Subscribe Conversion Value'},
  ],
  'mobile_app_purchase_roas': [
    {'key': 'app_custom_event.fb_mobile_purchase', 'label': 'Mobile App Purchase ROAS (Return on Ad Spend)'},
  ],
};


export const effectiveStatus = ['ACTIVE', 'PAUSED', 'PENDING_REVIEW', 'DISAPPROVED', 'PREAPPROVED', 'PENDING_BILLING_INFO', 'CAMPAIGN_PAUSED', 'ARCHIVED', 'ADSET_PAUSED', 'IN_PROCESS', 'WITH_ISSUES'];

export const standardEvents = new Set(['AddPaymentInfo', 'AddToCart', 'AddToWishlist', 'CompleteRegistration', 'Contact', 'CustomizeProduct', 'Donate', 'FindLocation', 'InitiateCheckout', 'Lead', 'PageView', 'Purchase', 'Schedule', 'Search', 'StartTrial', 'SubmitApplication', 'Subscribe', 'ViewContent']);
export const noneCustomInsights = new Set(['offsite_conversion.fb_pixel_custom', 'omni_custom']);

export const availableBreakdowns = new Set(['age', 'country', 'gender', 'impression_device', 'product_id', 'region', 'dma', 'frequency_value', 'hourly_stats_aggregated_by_advertiser_time_zone', 'hourly_stats_aggregated_by_audience_time_zone', 'place_page_id', 'publisher_platform', 'platform_position', 'device_platform']);
export const availableActionBreakdowns = new Set(['action_device', 'action_canvas_component_name', 'action_carousel_card_id', 'action_carousel_card_name', 'action_destination', 'action_reaction', 'action_target_id', 'action_type', 'action_video_sound', 'action_video_type']);

export const liveBreakdowns = ['ad_format_asset', 'body_asset', 'call_to_action_asset', 'description_asset', 'image_asset', 'link_url_asset', 'title_asset', 'video_asset']; // TODO move here all live availableBreakdowns (remove from table insights, add via schema)
export const liveBreakdownsFields = ['ad_format_asset', 'body_asset_id', 'body_asset_text', 'call_to_action_asset_id', 'call_to_action_asset_name', 'description_asset_id', 'description_asset_text', 'image_asset_id', 'image_asset_hash', 'image_asset_name', 'image_asset_url', 'link_url_asset_id', 'link_url_asset_website_url', 'title_asset_id', 'title_asset_text', 'video_asset_id', 'video_asset_video_id', 'video_asset_thumbnail_url', 'video_asset_thumbnail_hash', 'video_asset_video_name', 'video_asset_video_url'];
export const liveBreakdownsFieldsSemanticType: Dictionary<string> = {
  image_asset_url: 'IMAGE',
  link_url_asset_website_url: 'URL',
  video_asset_thumbnail_url: 'IMAGE'
};

export const siteSourceName: Dictionary<string> = {
  facebook: 'fb',
  instagram: 'ig',
  messenger: 'msg',
  audience_network: 'an',
};

export const utmFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
export const utmVariableMapping = {
  'campaign.name': 'campaign_name',
  'campaign.id': 'campaign_id',
  'adset.name': 'adset_name',
  'adset.id': 'adset_id',
  'ad.name': 'ad_name',
  'ad.id': 'ad_id',
};
export const utmVariableMappingFromInsights = {
  'site_source_name': 'site_source_name',
  'placement': 'platform_position',
};

// For facebook pages
export const pageMetrics: TypedDictionary<FacebookPagesType, string[]> = {
  'pages': ['page_content_activity_by_action_type_unique', 'page_content_activity_by_age_gender_unique', 'page_content_activity_by_city_unique', 'page_content_activity_by_country_unique', 'page_content_activity_by_locale_unique', 'page_content_activity', 'page_content_activity_by_action_type', 'page_impressions', 'page_impressions_unique', 'page_impressions_paid', 'page_impressions_paid_unique', 'page_impressions_organic', 'page_impressions_organic_unique', 'page_impressions_viral', 'page_impressions_viral_unique', 'page_impressions_nonviral', 'page_impressions_nonviral_unique', 'page_impressions_by_story_type', 'page_impressions_by_story_type_unique', 'page_impressions_by_city_unique', 'page_impressions_by_country_unique', 'page_impressions_by_locale_unique', 'page_impressions_by_age_gender_unique', 'page_impressions_frequency_distribution', 'page_impressions_viral_frequency_distribution', 'page_engaged_users', 'page_post_engagements', 'page_consumptions', 'page_consumptions_unique', 'page_consumptions_by_consumption_type', 'page_consumptions_by_consumption_type_unique', 'page_places_checkin_total', 'page_places_checkin_total_unique', 'page_places_checkin_mobile', 'page_places_checkin_mobile_unique', 'page_places_checkins_by_age_gender', 'page_places_checkins_by_locale', 'page_places_checkins_by_country', 'page_negative_feedback', 'page_negative_feedback_unique', 'page_negative_feedback_by_type', 'page_positive_feedback_by_type', 'page_negative_feedback_by_type_unique', 'page_positive_feedback_by_type_unique', 'page_fans_online', 'page_fans_online_per_day', 'page_fan_adds_by_paid_non_paid_unique', 'page_actions_post_reactions_like_total', 'page_actions_post_reactions_love_total', 'page_actions_post_reactions_wow_total', 'page_actions_post_reactions_haha_total', 'page_actions_post_reactions_sorry_total', 'page_actions_post_reactions_anger_total', 'page_actions_post_reactions_total', 'page_total_actions', 'page_cta_clicks_logged_in_total', 'page_cta_clicks_logged_in_unique', 'page_cta_clicks_by_site_logged_in_unique', 'page_cta_clicks_by_age_gender_logged_in_unique', 'page_cta_clicks_logged_in_by_country_unique', 'page_cta_clicks_logged_in_by_city_unique', 'page_call_phone_clicks_logged_in_unique', 'page_call_phone_clicks_by_age_gender_logged_in_unique', 'page_call_phone_clicks_logged_in_by_country_unique', 'page_call_phone_clicks_logged_in_by_city_unique', 'page_call_phone_clicks_by_site_logged_in_unique', 'page_get_directions_clicks_logged_in_unique', 'page_get_directions_clicks_by_age_gender_logged_in_unique', 'page_get_directions_clicks_logged_in_by_country_unique', 'page_get_directions_clicks_logged_in_by_city_unique', 'page_get_directions_clicks_by_site_logged_in_unique', 'page_website_clicks_logged_in_unique', 'page_website_clicks_by_age_gender_logged_in_unique', 'page_website_clicks_logged_in_by_country_unique', 'page_website_clicks_logged_in_by_city_unique', 'page_website_clicks_by_site_logged_in_unique', 'page_fan_adds', 'page_fan_adds_unique', 'page_fans_by_like_source', 'page_fans_by_like_source_unique', 'page_fan_removes', 'page_fan_removes_unique', 'page_fans_by_unlike_source_unique', 'page_tab_views_login_top_unique', 'page_tab_views_login_top', 'page_tab_views_logout_top', 'page_views_total', 'page_views_logout', 'page_views_logged_in_total', 'page_views_logged_in_unique', 'page_views_external_referrals', 'page_views_by_profile_tab_total', 'page_views_by_profile_tab_logged_in_unique', 'page_views_by_internal_referer_logged_in_unique', 'page_views_by_site_logged_in_unique', 'page_views_by_age_gender_logged_in_unique', 'page_views_by_referers_logged_in_unique', 'page_video_views', 'page_video_views_paid', 'page_video_views_organic', 'page_video_views_by_paid_non_paid', 'page_video_views_autoplayed', 'page_video_views_click_to_play', 'page_video_views_unique', 'page_video_repeat_views', 'page_video_complete_views_30s', 'page_video_complete_views_30s_paid', 'page_video_complete_views_30s_organic', 'page_video_complete_views_30s_autoplayed', 'page_video_complete_views_30s_click_to_play', 'page_video_complete_views_30s_unique', 'page_video_complete_views_30s_repeat_views', 'page_video_views_10s', 'page_video_views_10s_paid', 'page_video_views_10s_organic', 'page_video_views_10s_autoplayed', 'page_video_views_10s_click_to_play', 'page_video_views_10s_unique', 'page_video_views_10s_repeat', 'page_video_view_time', 'page_posts_impressions', 'page_posts_impressions_unique', 'page_posts_impressions_paid', 'page_posts_impressions_paid_unique', 'page_posts_impressions_organic', 'page_posts_impressions_organic_unique', 'page_posts_served_impressions_organic_unique', 'page_posts_impressions_viral', 'page_posts_impressions_viral_unique', 'page_posts_impressions_nonviral', 'page_posts_impressions_nonviral_unique', 'page_posts_impressions_frequency_distribution', 'post_video_views_organic', 'post_video_views_paid', 'post_video_views', 'post_video_views_10s', 'post_video_views_10s_paid', 'post_video_view_time', 'post_video_view_time_organic', 'post_video_ad_break_ad_impressions', 'post_video_ad_break_earnings', 'post_video_ad_break_ad_cpm', 'page_messages_total_messaging_connections', 'page_messages_new_conversations_unique', 'page_messages_blocked_conversations_unique', 'page_messages_reported_conversations_unique'],
  'pages_lifetime': ['page_fans', 'page_fans_locale', 'page_fans_city', 'page_fans_country', 'page_fans_gender_age']
};
export const postMetrics = ['post_activity', 'post_activity_unique', 'post_activity_by_action_type_unique', 'post_video_complete_views_30s_autoplayed', 'post_video_complete_views_30s_clicked_to_play', 'post_video_complete_views_30s_organic', 'post_video_complete_views_30s_paid', 'post_video_complete_views_30s_unique', 'post_impressions', 'post_impressions_unique', 'post_impressions_paid', 'post_impressions_paid_unique', 'post_impressions_fan', 'post_impressions_fan_unique', 'post_impressions_fan_paid', 'post_impressions_fan_paid_unique', 'post_impressions_organic', 'post_impressions_organic_unique', 'post_impressions_viral', 'post_impressions_viral_unique', 'post_impressions_nonviral', 'post_impressions_nonviral_unique', 'post_impressions_by_story_type', 'post_impressions_by_story_type_unique', 'post_engaged_users', 'post_negative_feedback', 'post_negative_feedback_unique', 'post_negative_feedback_by_type', 'page_positive_feedback_by_type', 'page_negative_feedback_by_type_unique', 'page_positive_feedback_by_type_unique', 'post_engaged_fan', 'post_clicks', 'post_clicks_unique', 'post_clicks_by_type', 'post_clicks_by_type_unique', 'post_reactions_by_type_total', 'post_video_avg_time_watched', 'post_video_complete_views_organic', 'post_video_complete_views_organic_unique', 'post_video_complete_views_paid', 'post_video_complete_views_paid_unique', 'post_video_retention_graph', 'post_video_retention_graph_clicked_to_play', 'post_video_retention_graph_autoplayed', 'post_video_views_organic', 'post_video_views_organic_unique', 'post_video_views_paid', 'post_video_views_paid_unique', 'post_video_length', 'post_video_views', 'post_video_views_unique', 'post_video_views_autoplayed', 'post_video_views_clicked_to_play', 'post_video_views_10s', 'post_video_views_10s_unique', 'post_video_views_10s_autoplayed', 'post_video_views_10s_clicked_to_play', 'post_video_views_10s_organic', 'post_video_views_10s_paid', 'post_video_views_10s_sound_on', 'post_video_views_sound_on', 'post_video_view_time', 'post_video_view_time_organic', 'post_video_view_time_by_age_bucket_and_gender', 'post_video_view_time_by_region_id', 'post_video_views_by_distribution_type', 'post_video_view_time_by_distribution_type', 'post_video_view_time_by_country_id'];
export const postMetricsReactions = ['post_reactions_like_total', 'post_reactions_love_total', 'post_reactions_wow_total', 'post_reactions_haha_total', 'post_reactions_sorry_total', 'post_reactions_anger_total'];

export const postFields = ['admin_creator', 'application', 'backdated_time', 'call_to_action', 'child_attachments', 'coordinates', 'created_time', 'event', 'expanded_height', 'expanded_width', 'feed_targeting', 'from', 'full_picture', 'height', 'icon', 'id', 'instagram_eligibility', 'is_app_share', 'is_expired', 'is_hidden', 'is_instagram_eligible', 'is_popular', 'is_published', 'is_spherical', 'message', 'message_tags', 'multi_share_end_card', 'multi_share_optimized', 'parent_id', 'picture', 'place', 'promotable_id', 'promotion_status', 'properties', 'scheduled_publish_time', 'status_type', 'story', 'story_tags', 'subscribed', 'target', 'targeting', 'timeline_visibility', 'updated_time', 'via', 'video_buying_eligibility', 'width', 'permalink_url', 'privacy'];
export const videoFields = ['title', 'video_insights', 'from', 'id', 'icon', 'length', 'picture', 'place', 'source', 'created_time', 'description'];

export const postReactions = ['like', 'love', 'wow', 'haha', 'sad', 'angry']; // THANKFUL, PRIDE, CARE
export const postInsightsReactions: Dictionary = {
  'sad': 'sorry',
  'angry': 'anger'
};

// For facebook instagram
export const instagramMetrics = {
  'media': [],
  'media_insights': ['engagement', 'impressions', 'reach', 'saved', 'comments', 'likes', 'shares', 'total_interactions'],
  'stories': ['exits', 'impressions', 'reach', 'replies', 'taps_forward', 'taps_back'],
  'account_daily': ['impressions', 'reach', 'website_clicks', 'profile_views', 'email_contacts', 'get_directions_clicks', 'phone_call_clicks', 'text_message_clicks'],
  'account_followers_daily': ['follower_count'],
  'account_lifetime': ['audience_city', 'audience_country', 'audience_gender_age', 'audience_locale'],
};
export const instagramFields = {
  'media': ['media_url', 'comments_count', 'ig_id', 'id', 'is_comment_enabled', 'like_count', 'media_type', 'media_product_type', 'owner', 'permalink', 'shortcode', 'thumbnail_url', 'timestamp', 'username', 'caption'],
  'media_insights': ['id', 'media_type', 'media_product_type', 'timestamp'],
  'stories': ['id', 'ig_id', 'media_type', 'media_url', 'owner', 'permalink', 'shortcode', 'thumbnail_url', 'timestamp', 'username', 'caption'],
  'account': ['name', 'followers_count', 'follows_count', 'media_count', 'profile_picture_url', 'website'],
};

export const instagramRequiredFields: Dictionary<string[]> = {
  'media_insights': ['media_type', 'media_product_type'],
};