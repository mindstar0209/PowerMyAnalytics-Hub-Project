import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

// Oauth scopes: https://developers.facebook.com/docs/permissions/reference/

export const facebookOauthScopes: Dictionary<string> = {
  email: "The email permission allows your app to read a person's primary email address.",
  ads_management:
    'The ads_management permission allows your app to both read and manage the Ads account it owns, or has been granted access to, by the Ad account owner.',
  ads_read:
    'The ads_read permission allows your app to access the Ads Insights API to pull Ads report information for Ad accounts you own or have been granted access to by the owner or owners of other ad accounts through this permission.',
  business_management:
    'The business_management permission allows your app to read and write with the Business Manager API.',
  instagram_basic:
    "The instagram_basic permission allows your app to read an Instagram account profile's info and media.",
  instagram_manage_insights:
    'The instagram_manage_insights permission allows your app to get access to insights for the Instagram account linked to a Facebook Page.',
  leads_retrieval:
    'The leads_retrieval permission allows your app to retrieve and read all information captured by a lead ads form associated with an ad created in Ads Manager or the Marketing API.',
  read_insights:
    'The read_insights permission allows your app to read the Insights data for Pages, apps and web domains the person owns.',
  pages_read_engagement:
    'The pages_read_engagement permission allows your app to read content (posts, photos, videos, events) posted by the Page, read followers data (including name, PSID), and profile picture, and read metadata and other insights about the Page.',
  pages_read_user_content:
    'The pages_read_user_content permission allows your app to read user generated content on the Page, such as posts, comments, and ratings by users or other Pages, and to delete user comments on Page posts.',
  pages_show_list: 'The pages_show_list permission allows your app to access the list of Pages a person manages.',
};
