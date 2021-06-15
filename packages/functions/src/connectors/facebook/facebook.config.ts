import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {FacebookPagesType} from './facebook_pages.connector';


export interface FacebookAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://developers.facebook.com/apps/1459933777609153/fb-login/settings/?business_id=230009764132409
export const facebookAuthenticationConfig: FacebookAuthenticationConfig = {
  clientId: '1459933777609153',
  clientSecret: 'a6be4a19730bdf78285f0bebc0a8298a',
  tokenHost: 'https://graph.facebook.com/',
  tokenPath: 'v10.0/oauth/access_token',
  authorizationHost: 'https://www.facebook.com/v10.0/',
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
  apiUrl: 'https://graph.facebook.com/v10.0/'
};


// For facebook ads
export const insightsFields = ['campaign_id', 'adset_id', 'date_start', 'impressions', 'spend', 'reach', 'frequency', 'objective', 'actions', 'action_values', 'conversions', 'conversion_values', 'account_currency', 'account_id', 'account_name', 'ad_id', 'ad_name', 'buying_type', 'canvas_avg_view_percent', 'canvas_avg_view_time', 'clicks', 'cost_per_estimated_ad_recallers', 'cost_per_inline_link_click', 'cost_per_inline_post_engagement', 'cost_per_outbound_click', 'cost_per_thruplay', 'cost_per_unique_click', 'cost_per_unique_inline_link_click', 'cost_per_unique_outbound_click', 'cpc', 'cpm', 'cpp', 'ctr', 'date_stop', 'estimated_ad_recall_rate', 'estimated_ad_recallers', 'inline_link_click_ctr', 'inline_link_clicks', 'inline_post_engagement', 'mobile_app_purchase_roas', 'outbound_clicks', 'outbound_clicks_ctr', 'social_spend', 'unique_actions', 'unique_clicks', 'unique_ctr', 'unique_inline_link_click_ctr', 'unique_inline_link_clicks', 'unique_link_clicks_ctr', 'unique_outbound_clicks', 'unique_outbound_clicks_ctr', 'video_30_sec_watched_actions', 'video_avg_time_watched_actions', 'video_p100_watched_actions', 'video_p25_watched_actions', 'video_p50_watched_actions', 'video_p75_watched_actions', 'video_p95_watched_actions', 'video_play_actions', 'video_thruplay_watched_actions', 'website_ctr', 'website_purchase_roas', 'quality_ranking'];
export const pixelsFields = ['name', 'creation_time', 'creator', 'enable_automatic_matching', 'id', 'last_fired_time', 'can_proxy'];
export const creativesFields = ['name', 'title', 'body', 'object_type', 'object_url', 'status', 'object_id', 'object_story_id', 'url_tags', 'link_url', 'call_to_action_type', 'image_url', 'template_url', 'applink_treatment', 'instagram_story_id', 'instagram_actor_id', 'thumbnail_url', 'adlabels', 'asset_feed_spec', 'object_story_spec','actor_id'];
export const adsFields = ['status', 'creative', 'adset_id', 'preview_shareable_link', 'bid_amount', 'created_time', 'name'];
// export const adsetsFields = ['created_time', 'campaign', 'account_id', 'adlabels', 'adset_schedule', 'asset_feed_id', 'attribution_spec', 'bid_adjustments', 'bid_constraints', 'bid_info', 'bid_strategy', 'billing_event', 'campaign_id', 'configured_status', 'creative_sequence', 'daily_min_spend_target', 'daily_spend_cap', 'destination_type', 'effective_status', 'end_time', 'frequency_control_specs', 'id', 'instagram_actor_id', 'is_dynamic_creative', 'learning_stage_info', 'lifetime_imps', 'lifetime_min_spend_target', 'lifetime_spend_cap', 'multi_optimization_goal_weight', 'name', 'optimization_goal', 'optimization_sub_event', 'pacing_type', 'promoted_object', 'recommendations', 'recurring_budget_semantics', 'review_feedback', 'rf_prediction_id', 'source_adset', 'source_adset_id', 'start_time', 'status', 'targeting', 'time_based_ad_rotation_id_blocks', 'time_based_ad_rotation_intervals', 'updated_time', 'use_new_app_click'];
export const adsetsFields = ['created_time', 'campaign', 'account_id', 'adlabels', 'adset_schedule', 'bid_adjustments', 'bid_strategy', 'campaign_id', 'configured_status', 'creative_sequence', 'daily_min_spend_target', 'daily_spend_cap', 'destination_type', 'effective_status', 'end_time', 'frequency_control_specs', 'id', 'instagram_actor_id', 'is_dynamic_creative', 'learning_stage_info', 'lifetime_imps', 'lifetime_min_spend_target', 'lifetime_spend_cap', 'multi_optimization_goal_weight', 'name', 'pacing_type', 'recurring_budget_semantics', 'source_adset', 'start_time', 'status', 'time_based_ad_rotation_id_blocks', 'time_based_ad_rotation_intervals', 'updated_time', 'use_new_app_click', 'attribution_spec']; // reduce from all below
export const adsetsCurrencyFields = ['budget_remaining', 'daily_budget', 'lifetime_budget', 'bid_amount'];
export const campaignsFields = ['created_time', 'adlabels', 'bid_strategy', 'buying_type', 'effective_status', 'name', 'id', 'objective', 'start_time', 'status', 'stop_time', 'updated_time'];
export const campaignsCurrencyFields = ['budget_remaining', 'daily_budget', 'lifetime_budget'];

export const effectiveStatus = ['ACTIVE', 'PAUSED', 'PENDING_REVIEW', 'DISAPPROVED', 'PREAPPROVED', 'PENDING_BILLING_INFO', 'CAMPAIGN_PAUSED', 'ARCHIVED', 'ADSET_PAUSED', 'IN_PROCESS', 'WITH_ISSUES'];

export const standardEvents = new Set(['AddPaymentInfo', 'AddToCart', 'AddToWishlist', 'CompleteRegistration', 'Contact', 'CustomizeProduct', 'Donate', 'FindLocation', 'InitiateCheckout', 'Lead', 'PageView', 'Purchase', 'Schedule', 'Search', 'StartTrial', 'SubmitApplication', 'Subscribe', 'ViewContent']);
export const noneCustomInsights = new Set(['offsite_conversion.fb_pixel_custom', 'omni_custom']);

export const availableBreakdowns = new Set(['age', 'country', 'gender', 'impression_device', 'product_id', 'region', 'dma', 'frequency_value', 'hourly_stats_aggregated_by_advertiser_time_zone', 'hourly_stats_aggregated_by_audience_time_zone', 'place_page_id', 'publisher_platform', 'platform_position', 'device_platform']);
export const availableActionBreakdowns = new Set(['action_device', 'action_canvas_component_name', 'action_carousel_card_id', 'action_carousel_card_name', 'action_destination', 'action_reaction', 'action_target_id', 'action_type', 'action_video_sound', 'action_video_type']);

export const utmFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
export const utmVariableMapping = {
  'campaign.name': 'campaign_name',
  'campaign.id': 'campaign_id',
  'adset.name': 'adset_name',
  'adset.id': 'adset_id',
  'ad.name': 'ad_name',
  'ad.id': 'ad_id',
  'site_source_name': 'publisher_platform',
  'placement': 'platform_position',
};

// For facebook pages
export const pageMetrics: TypedDictionary<FacebookPagesType, string[]> = {
  'pages': ['page_content_activity_by_action_type_unique', 'page_content_activity_by_age_gender_unique', 'page_content_activity_by_city_unique', 'page_content_activity_by_country_unique', 'page_content_activity_by_locale_unique', 'page_content_activity', 'page_content_activity_by_action_type', 'page_impressions', 'page_impressions_unique', 'page_impressions_paid', 'page_impressions_paid_unique', 'page_impressions_organic', 'page_impressions_organic_unique', 'page_impressions_viral', 'page_impressions_viral_unique', 'page_impressions_nonviral', 'page_impressions_nonviral_unique', 'page_impressions_by_story_type', 'page_impressions_by_story_type_unique', 'page_impressions_by_city_unique', 'page_impressions_by_country_unique', 'page_impressions_by_locale_unique', 'page_impressions_by_age_gender_unique', 'page_impressions_frequency_distribution', 'page_impressions_viral_frequency_distribution', 'page_engaged_users', 'page_post_engagements', 'page_consumptions', 'page_consumptions_unique', 'page_consumptions_by_consumption_type', 'page_consumptions_by_consumption_type_unique', 'page_places_checkin_total', 'page_places_checkin_total_unique', 'page_places_checkin_mobile', 'page_places_checkin_mobile_unique', 'page_places_checkins_by_age_gender', 'page_places_checkins_by_locale', 'page_places_checkins_by_country', 'page_negative_feedback', 'page_negative_feedback_unique', 'page_negative_feedback_by_type', 'page_positive_feedback_by_type', 'page_negative_feedback_by_type_unique', 'page_positive_feedback_by_type_unique', 'page_fans_online', 'page_fans_online_per_day', 'page_fan_adds_by_paid_non_paid_unique', 'page_actions_post_reactions_like_total', 'page_actions_post_reactions_love_total', 'page_actions_post_reactions_wow_total', 'page_actions_post_reactions_haha_total', 'page_actions_post_reactions_sorry_total', 'page_actions_post_reactions_anger_total', 'page_actions_post_reactions_total', 'page_total_actions', 'page_cta_clicks_logged_in_total', 'page_cta_clicks_logged_in_unique', 'page_cta_clicks_by_site_logged_in_unique', 'page_cta_clicks_by_age_gender_logged_in_unique', 'page_cta_clicks_logged_in_by_country_unique', 'page_cta_clicks_logged_in_by_city_unique', 'page_call_phone_clicks_logged_in_unique', 'page_call_phone_clicks_by_age_gender_logged_in_unique', 'page_call_phone_clicks_logged_in_by_country_unique', 'page_call_phone_clicks_logged_in_by_city_unique', 'page_call_phone_clicks_by_site_logged_in_unique', 'page_get_directions_clicks_logged_in_unique', 'page_get_directions_clicks_by_age_gender_logged_in_unique', 'page_get_directions_clicks_logged_in_by_country_unique', 'page_get_directions_clicks_logged_in_by_city_unique', 'page_get_directions_clicks_by_site_logged_in_unique', 'page_website_clicks_logged_in_unique', 'page_website_clicks_by_age_gender_logged_in_unique', 'page_website_clicks_logged_in_by_country_unique', 'page_website_clicks_logged_in_by_city_unique', 'page_website_clicks_by_site_logged_in_unique', 'page_fan_adds', 'page_fan_adds_unique', 'page_fans_by_like_source', 'page_fans_by_like_source_unique', 'page_fan_removes', 'page_fan_removes_unique', 'page_fans_by_unlike_source_unique', 'page_tab_views_login_top_unique', 'page_tab_views_login_top', 'page_tab_views_logout_top', 'page_views_total', 'page_views_logout', 'page_views_logged_in_total', 'page_views_logged_in_unique', 'page_views_external_referrals', 'page_views_by_profile_tab_total', 'page_views_by_profile_tab_logged_in_unique', 'page_views_by_internal_referer_logged_in_unique', 'page_views_by_site_logged_in_unique', 'page_views_by_age_gender_logged_in_unique', 'page_views_by_referers_logged_in_unique', 'page_video_views', 'page_video_views_paid', 'page_video_views_organic', 'page_video_views_by_paid_non_paid', 'page_video_views_autoplayed', 'page_video_views_click_to_play', 'page_video_views_unique', 'page_video_repeat_views', 'page_video_complete_views_30s', 'page_video_complete_views_30s_paid', 'page_video_complete_views_30s_organic', 'page_video_complete_views_30s_autoplayed', 'page_video_complete_views_30s_click_to_play', 'page_video_complete_views_30s_unique', 'page_video_complete_views_30s_repeat_views', 'page_video_views_10s', 'page_video_views_10s_paid', 'page_video_views_10s_organic', 'page_video_views_10s_autoplayed', 'page_video_views_10s_click_to_play', 'page_video_views_10s_unique', 'page_video_views_10s_repeat', 'page_video_view_time', 'page_posts_impressions', 'page_posts_impressions_unique', 'page_posts_impressions_paid', 'page_posts_impressions_paid_unique', 'page_posts_impressions_organic', 'page_posts_impressions_organic_unique', 'page_posts_served_impressions_organic_unique', 'page_posts_impressions_viral', 'page_posts_impressions_viral_unique', 'page_posts_impressions_nonviral', 'page_posts_impressions_nonviral_unique', 'page_posts_impressions_frequency_distribution', 'post_video_views_organic', 'post_video_views_paid', 'post_video_views', 'post_video_views_10s', 'post_video_views_10s_paid', 'post_video_view_time', 'post_video_view_time_organic', 'post_video_ad_break_ad_impressions', 'post_video_ad_break_earnings', 'post_video_ad_break_ad_cpm', 'page_messages_total_messaging_connections', 'page_messages_new_conversations_unique', 'page_messages_blocked_conversations_unique', 'page_messages_reported_conversations_unique'],
  'pages_lifetime': ['page_fans', 'page_fans_locale', 'page_fans_city', 'page_fans_country', 'page_fans_gender_age']
};
export const postMetrics = ['post_activity', 'post_activity_unique', 'post_activity_by_action_type_unique', 'post_video_complete_views_30s_autoplayed', 'post_video_complete_views_30s_clicked_to_play', 'post_video_complete_views_30s_organic', 'post_video_complete_views_30s_paid', 'post_video_complete_views_30s_unique', 'post_impressions', 'post_impressions_unique', 'post_impressions_paid', 'post_impressions_paid_unique', 'post_impressions_fan', 'post_impressions_fan_unique', 'post_impressions_fan_paid', 'post_impressions_fan_paid_unique', 'post_impressions_organic', 'post_impressions_organic_unique', 'post_impressions_viral', 'post_impressions_viral_unique', 'post_impressions_nonviral', 'post_impressions_nonviral_unique', 'post_impressions_by_story_type', 'post_impressions_by_story_type_unique', 'post_engaged_users', 'post_negative_feedback', 'post_negative_feedback_unique', 'post_negative_feedback_by_type', 'page_positive_feedback_by_type', 'page_negative_feedback_by_type_unique', 'page_positive_feedback_by_type_unique', 'post_engaged_fan', 'post_clicks', 'post_clicks_unique', 'post_clicks_by_type', 'post_clicks_by_type_unique', 'post_reactions_by_type_total', 'post_video_avg_time_watched', 'post_video_complete_views_organic', 'post_video_complete_views_organic_unique', 'post_video_complete_views_paid', 'post_video_complete_views_paid_unique', 'post_video_retention_graph', 'post_video_retention_graph_clicked_to_play', 'post_video_retention_graph_autoplayed', 'post_video_views_organic', 'post_video_views_organic_unique', 'post_video_views_paid', 'post_video_views_paid_unique', 'post_video_length', 'post_video_views', 'post_video_views_unique', 'post_video_views_autoplayed', 'post_video_views_clicked_to_play', 'post_video_views_10s', 'post_video_views_10s_unique', 'post_video_views_10s_autoplayed', 'post_video_views_10s_clicked_to_play', 'post_video_views_10s_organic', 'post_video_views_10s_paid', 'post_video_views_10s_sound_on', 'post_video_views_sound_on', 'post_video_view_time', 'post_video_view_time_organic', 'post_video_view_time_by_age_bucket_and_gender', 'post_video_view_time_by_region_id', 'post_video_views_by_distribution_type', 'post_video_view_time_by_distribution_type', 'post_video_view_time_by_country_id'];
export const postMetricsReactions = ['post_reactions_like_total', 'post_reactions_love_total', 'post_reactions_wow_total', 'post_reactions_haha_total', 'post_reactions_sorry_total', 'post_reactions_anger_total'];

export const postFields = ['admin_creator', 'application', 'backdated_time', 'call_to_action', 'child_attachments', 'comments_mirroring_domain', 'coordinates', 'created_time', 'event', 'expanded_height', 'expanded_width', 'feed_targeting', 'from', 'full_picture', 'height', 'icon', 'id', 'instagram_eligibility', 'is_app_share', 'is_expired', 'is_hidden', 'is_instagram_eligible', 'is_popular', 'is_published', 'is_spherical', 'message', 'message_tags', 'multi_share_end_card', 'multi_share_optimized', 'parent_id', 'picture', 'place', 'promotable_id', 'promotion_status', 'properties', 'scheduled_publish_time', 'status_type', 'story', 'story_tags', 'subscribed', 'target', 'targeting', 'timeline_visibility', 'updated_time', 'via', 'video_buying_eligibility', 'width', 'permalink_url', 'privacy'];
export const videoFields = ['title', 'video_insights', 'from', 'id', 'icon', 'length', 'picture', 'place', 'source', 'created_time', 'description'];

export const postReactions = ['like', 'love', 'wow', 'haha', 'sad', 'angry']; // THANKFUL, PRIDE, CARE
export const postInsightsReactions: Dictionary = {
  'sad': 'sorry',
  'angry': 'anger'
};

// For facebook instagram
export const instagramMetrics = {
  'media': ['engagement', 'impressions', 'reach', 'saved'],
  'stories': ['exits', 'impressions', 'reach', 'replies', 'taps_forward', 'taps_back'],
  'account': ['impressions', 'reach', 'follower_count', 'website_clicks', 'profile_views', 'email_contacts', 'get_directions_clicks', 'phone_call_clicks', 'text_message_clicks'],
  'account_lifetime': ['audience_city', 'audience_country', 'audience_gender_age', 'audience_locale'],
};
export const instagramFields = {
  'media': ['media_url', 'comments_count', 'ig_id', 'id', 'is_comment_enabled', 'like_count', 'media_type', 'owner', 'permalink', 'shortcode', 'thumbnail_url', 'timestamp', 'username', 'caption'],
  'stories': ['id', 'ig_id', 'media_type', 'media_url', 'owner', 'permalink', 'shortcode', 'thumbnail_url', 'timestamp', 'username', 'caption'],
  'account': ['name', 'followers_count', 'follows_count', 'media_count', 'profile_picture_url', 'website'],
};
