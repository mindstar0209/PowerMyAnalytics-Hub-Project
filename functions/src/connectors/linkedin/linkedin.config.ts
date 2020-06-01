import {GrantAuthenticationConfig} from '../base/base.oauth.grant';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface LinkedInAuthenticationConfig extends GrantAuthenticationConfig {
  apiUrl: string;
}

// https://www.linkedin.com/developers/apps/42048444/auth
export const linkedinAuthenticationConfig: LinkedInAuthenticationConfig = {
  clientId: '78v2htnlvni36f',
  clientSecret: '8BiaUtfb6CEOCRlh',
  tokenHost: 'https://www.linkedin.com/oauth/v2/',
  tokenPath: 'accessToken',
  authorizationPath: 'authorization',
  authScope: [
    'r_basicprofile',
    'r_emailaddress',
    'rw_organization_admin',
    'r_organization_social',
    'r_ads',
    'r_ads_reporting'
  ],
  apiUrl: 'https://api.linkedin.com'
};

// LinkedIn Ads
export const LinkedInAdsMetrics = ['actionClicks','adUnitClicks', 'approximateUniqueImpressions','clicks', 'commentLikes','comments','companyPageClicks', 'costInLocalCurrency','externalWebsiteConversions','externalWebsitePostClickConversions', 'externalWebsitePostViewConversions','follows','fullScreenPlays', 'impressions','landingPageClicks','leadGenerationMailContactInfoShares', 'leadGenerationMailInterestedClicks','likes','oneClickLeadFormOpens', 'oneClickLeads','opens','otherEngagements', 'reactions','sends', 'shares','textUrlClicks', 'totalEngagements','videoCompletions','videoFirstQuartileCompletions', 'videoMidpointCompletions','videoStarts', 'videoThirdQuartileCompletions','videoViews','viralClicks', 'viralCommentLikes','viralComments', 'viralCompanyPageClicks','viralExternalWebsiteConversions', 'viralExternalWebsitePostClickConversions','viralExternalWebsitePostViewConversions', 'viralFollows','viralFullScreenPlays', 'viralImpressions','viralLandingPageClicks', 'viralLikes','viralOneClickLeadFormOpens', 'viralOneClickLeads','viralOtherEngagements', 'viralReactions','viralShares', 'viralTotalEngagements','viralVideoCompletions', 'viralVideoFirstQuartileCompletions','viralVideoMidpointCompletions', 'viralVideoStarts','viralVideoThirdQuartileCompletions', 'viralVideoViews'];
export const LinkedInAdsNonDemographicMetrics = ['conversionValueInLocalCurrency', 'cardImpressions', 'cardClicks', 'viralCardImpressions', 'viralCardClicks'];
export const LinkedInAdsRequiredFields = ['dateRange', 'pivotValues'];

export const LinkedInAdsCampaignType = ['TEXT_AD', 'SPONSORED_UPDATES', 'SPONSORED_INMAILS', 'DYNAMIC'];

export const LinkedInAdsCompanySizeMap: Dictionary<string> = {
  SIZE_1: '1',
  SIZE_2_TO_10: '2-10',
  SIZE_11_TO_50: '11-50',
  SIZE_51_TO_200: '51-200',
  SIZE_201_TO_500: '201-500',
  SIZE_501_TO_1000: '501-1,000',
  SIZE_1001_TO_5000: '1,001-5,000',
  SIZE_5001_TO_10000: '5,001-10,000',
  SIZE_10001_OR_MORE: '10,001+'
};
export const LinkedInAdsDictionary: Dictionary = {
  MEMBER_SENIORITY: 'seniorities',
  MEMBER_INDUSTRY: 'industries',
  MEMBER_JOB_FUNCTION: 'functions',
  MEMBER_SENIORITY_CAMPAIGNS: 'seniorities',
  MEMBER_INDUSTRY_CAMPAIGNS: 'industries',
  MEMBER_JOB_FUNCTION_CAMPAIGNS: 'functions',
};

// LinkedIn Companies
export const LinkedInCompaniesVideoMetrics = ['VIDEO_VIEW', 'VIEWER', 'TIME_WATCHED', 'TIME_WATCHED_FOR_VIDEO_VIEWS'];
export const LinkedInCompaniesFollower: Dictionary<{ name: string, map: string }> = {
  followerCountsByAssociationType: {name: 'associationType', map: 'associationType'},
  followerCountsByRegion: {name: 'region', map: 'regions'},
  followerCountsBySeniority: {name: 'seniority', map: 'seniorities'},
  followerCountsByIndustry: {name: 'industry', map: 'industries'},
  followerCountsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  followerCountsByFunction: {name: 'function', map: 'functions'},
  followerCountsByCountry: {name: 'country', map: 'countries'}
};
export const LinkedInCompaniesPage: Dictionary<{ name: string, map: string }> = {
  pageStatisticsByRegion: {name: 'region', map: 'regions'},
  pageStatisticsBySeniority: {name: 'seniority', map: 'seniorities'},
  pageStatisticsByIndustry: {name: 'industry', map: 'industries'},
  pageStatisticsByStaffCountRange: {name: 'staffCountRange', map: 'staffCountRange'},
  pageStatisticsByFunction: {name: 'function', map: 'functions'},
  pageStatisticsByCountry: {name: 'country', map: 'countries'},
  totalPageStatistics: {name: 'total', map: 'total'}
};

// TODO remove after few months from release V3 (2020-05-01)
// Users that in V2 have Organizations Brand and now have Organizations
// notify about the change
export const brandUsers = [
  'michi.miara@gmail.com',
  'lauraeabbott@googlemail.com',
  'michan@saleskracht.nl',
  'helena.taylor2014@outlook.com',
  'biplabpoddar606@gmail.com',
  'iqbal@alachisoft.com',
  'mcguiganc22@yahoo.com',
  'ganesh.mamodaly@businessleague.fr',
  'mattdowis@gmail.com',
  'ludo@up-to-you.ch',
  'matthijs@buzzalike.com',
  'marie.catherine@chapps.com',
  'stevedelporter@gmail.com',
  'chauhan.tanya1@googlemail.com',
  'philipp328@gmx.de',
  'egevans22@gmail.com',
  'socialmediatvh@gmail.com',
  'edsoares80@hotmail.com',
  'memri@memri.org',
  'adops@geetsverrept.be',
  'simonshah4@googlemail.com',
  'an.digi@thesachdevgroup.com',
  'af.vallefuoco@gmail.com',
  'claytonutzads@gmail.com',
  'clementine.lemal@live.fr',
  'dieter.borgert@gmail.com',
  'faranakmodaresi@gmail.com',
  'linkedin@pub.ammirati.fr',
  'finances@nothingad.com',
  'desaimaulee@gmail.com',
  'virteom@gmail.com',
  'dgeorge@coba.com',
  'taha.dharamsi@gmail.com',
  'kittusiva@outlook.com',
  'alexander.honeck@gmx.de',
  'briancoelho20@gmail.com',
  'doctorkovac@gmail.com',
  'john@wittmaekers.com',
  'quique@sakudarte.com',
  'viejax@gmail.com',
  'atzaman@hotmail.com',
  'katherineswanberg@gmail.com',
  'pietroscaligeri@gmail.com',
  'abhi.shimla009@gmail.com',
  'johnwechsler@gmail.com',
  'katrinamassey628@bigpond.com',
  'urjitak@gmail.com',
  'orestis@socialwayeservices.com',
  'will_86theng@yahoo.com.au',
  'murillosemensato@hotmail.com',
  'eric@digitalenvy.co',
  'wictoriamorari@gmail.com',
  'clara.lijewski@gmail.com',
  'melvin.lardenoye@mecc.nl',
  'sorincenusa@gmail.com',
  'hanne.roesems@intracto.com',
  'ladkins08@hotmail.com',
  'breanna@bearteam.tv',
  'alicekaal@live.nl',
  'ksaffywork@gmail.com',
  'jrmlandry@gmail.com',
  'sean@creativechameleon.co.uk',
  'lindselewis@gmail.com',
  'phil@teleeye.co.za',
  'maria.eugenia.viola@gmail.com',
  'steve021985@hotmail.co.uk',
  'melodydexter@gmail.com',
  'sjoerdvernooij@icloud.com',
  'socialmedia@alx.app',
  'erwin.timmermans@gmail.com',
  'chel@chelpixie.com',
  'menno@cbaconsult.eu',
  'joshuachazaro38@gmail.com',
  'roman.kucak@anodius.com',
  'dm@bea.be',
  'stelmach.filip@gmail.com',
  'kittusiva@outlook.com',
  'barry.aldridge@outlook.com',
  'brahmkshatriya.krunal@gmail.com',
  'levi@enkeldesign.no',
  'remco@remcovanderpluijm.nl',
  'omadrid@agrega.hn',
  'greger.rene@gmail.com',
  'jbbrunet82@yahoo.fr',
  'marcom@knowledgesynonyms.com',
  'brian@clarityqst.com',
  'adops@geetsverrept.be',
  'arjun.lalbhai@gmail.com',
  'rollis@hrmaximizer.com',
  'marzan@strategyinstitute.com',
  'david.pascual@natinnova.com',
  'ollie@olivertobey.com'
];
