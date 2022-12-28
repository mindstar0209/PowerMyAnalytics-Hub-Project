import {Client as SoapClient, createClientAsync as soapCreateClientAsync} from 'soap';
import {GetBidOpportunitiesRequest} from './definitions/GetBidOpportunitiesRequest';
import {GetBidOpportunitiesResponse} from './definitions/GetBidOpportunitiesResponse';
import {GetBudgetOpportunitiesRequest} from './definitions/GetBudgetOpportunitiesRequest';
import {GetBudgetOpportunitiesResponse} from './definitions/GetBudgetOpportunitiesResponse';
import {GetKeywordOpportunitiesRequest} from './definitions/GetKeywordOpportunitiesRequest';
import {GetKeywordOpportunitiesResponse} from './definitions/GetKeywordOpportunitiesResponse';
import {GetEstimatedBidByKeywordIdsRequest} from './definitions/GetEstimatedBidByKeywordIdsRequest';
import {GetEstimatedBidByKeywordIdsResponse} from './definitions/GetEstimatedBidByKeywordIdsResponse';
import {GetEstimatedPositionByKeywordIdsRequest} from './definitions/GetEstimatedPositionByKeywordIdsRequest';
import {GetEstimatedPositionByKeywordIdsResponse} from './definitions/GetEstimatedPositionByKeywordIdsResponse';
import {GetEstimatedBidByKeywordsRequest} from './definitions/GetEstimatedBidByKeywordsRequest';
import {GetEstimatedBidByKeywordsResponse} from './definitions/GetEstimatedBidByKeywordsResponse';
import {GetEstimatedPositionByKeywordsRequest} from './definitions/GetEstimatedPositionByKeywordsRequest';
import {GetEstimatedPositionByKeywordsResponse} from './definitions/GetEstimatedPositionByKeywordsResponse';
import {GetBidLandscapeByAdGroupIdsRequest} from './definitions/GetBidLandscapeByAdGroupIdsRequest';
import {GetBidLandscapeByAdGroupIdsResponse} from './definitions/GetBidLandscapeByAdGroupIdsResponse';
import {GetBidLandscapeByKeywordIdsRequest} from './definitions/GetBidLandscapeByKeywordIdsRequest';
import {GetBidLandscapeByKeywordIdsResponse} from './definitions/GetBidLandscapeByKeywordIdsResponse';
import {GetHistoricalKeywordPerformanceRequest} from './definitions/GetHistoricalKeywordPerformanceRequest';
import {GetHistoricalKeywordPerformanceResponse} from './definitions/GetHistoricalKeywordPerformanceResponse';
import {GetHistoricalSearchCountRequest} from './definitions/GetHistoricalSearchCountRequest';
import {GetHistoricalSearchCountResponse} from './definitions/GetHistoricalSearchCountResponse';
import {GetKeywordCategoriesRequest} from './definitions/GetKeywordCategoriesRequest';
import {GetKeywordCategoriesResponse} from './definitions/GetKeywordCategoriesResponse';
import {GetKeywordDemographicsRequest} from './definitions/GetKeywordDemographicsRequest';
import {GetKeywordDemographicsResponse} from './definitions/GetKeywordDemographicsResponse';
import {GetKeywordLocationsRequest} from './definitions/GetKeywordLocationsRequest';
import {GetKeywordLocationsResponse} from './definitions/GetKeywordLocationsResponse';
import {SuggestKeywordsForUrlRequest} from './definitions/SuggestKeywordsForUrlRequest';
import {SuggestKeywordsForUrlResponse} from './definitions/SuggestKeywordsForUrlResponse';
import {SuggestKeywordsFromExistingKeywordsRequest} from './definitions/SuggestKeywordsFromExistingKeywordsRequest';
import {SuggestKeywordsFromExistingKeywordsResponse} from './definitions/SuggestKeywordsFromExistingKeywordsResponse';
import {GetAuctionInsightDataRequest} from './definitions/GetAuctionInsightDataRequest';
import {GetAuctionInsightDataResponse} from './definitions/GetAuctionInsightDataResponse';
import {GetDomainCategoriesRequest} from './definitions/GetDomainCategoriesRequest';
import {GetDomainCategoriesResponse} from './definitions/GetDomainCategoriesResponse';
import {PutMetricDataRequest} from './definitions/PutMetricDataRequest';
import {PutMetricDataResponse} from './definitions/PutMetricDataResponse';
import {GetKeywordIdeaCategoriesRequest} from './definitions/GetKeywordIdeaCategoriesRequest';
import {GetKeywordIdeaCategoriesResponse} from './definitions/GetKeywordIdeaCategoriesResponse';
import {GetKeywordIdeasRequest} from './definitions/GetKeywordIdeasRequest';
import {GetKeywordIdeasResponse} from './definitions/GetKeywordIdeasResponse';
import {GetKeywordTrafficEstimatesRequest} from './definitions/GetKeywordTrafficEstimatesRequest';
import {GetKeywordTrafficEstimatesResponse} from './definitions/GetKeywordTrafficEstimatesResponse';
import {GetAutoApplyOptInStatusRequest} from './definitions/GetAutoApplyOptInStatusRequest';
import {GetAutoApplyOptInStatusResponse} from './definitions/GetAutoApplyOptInStatusResponse';
import {SetAutoApplyOptInStatusRequest} from './definitions/SetAutoApplyOptInStatusRequest';
import {SetAutoApplyOptInStatusResponse} from './definitions/SetAutoApplyOptInStatusResponse';
import {GetPerformanceInsightsDetailDataByAccountIdRequest} from './definitions/GetPerformanceInsightsDetailDataByAccountIdRequest';
import {GetPerformanceInsightsDetailDataByAccountIdResponse} from './definitions/GetPerformanceInsightsDetailDataByAccountIdResponse';
import {GetRecommendationsRequest} from './definitions/GetRecommendationsRequest';
import {GetRecommendationsResponse} from './definitions/GetRecommendationsResponse';
import {TagRecommendationsRequest} from './definitions/TagRecommendationsRequest';
import {TagRecommendationsResponse} from './definitions/TagRecommendationsResponse';
import {AdInsightService} from './services/AdInsightService';

export interface AdInsightServiceClient extends SoapClient {
  AdInsightService: AdInsightService;
  GetBidOpportunitiesAsync(
    getBidOpportunitiesRequest: GetBidOpportunitiesRequest
  ): Promise<[result: GetBidOpportunitiesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetBudgetOpportunitiesAsync(
    getBudgetOpportunitiesRequest: GetBudgetOpportunitiesRequest
  ): Promise<[result: GetBudgetOpportunitiesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordOpportunitiesAsync(
    getKeywordOpportunitiesRequest: GetKeywordOpportunitiesRequest
  ): Promise<[result: GetKeywordOpportunitiesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetEstimatedBidByKeywordIdsAsync(
    getEstimatedBidByKeywordIdsRequest: GetEstimatedBidByKeywordIdsRequest
  ): Promise<[result: GetEstimatedBidByKeywordIdsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetEstimatedPositionByKeywordIdsAsync(
    getEstimatedPositionByKeywordIdsRequest: GetEstimatedPositionByKeywordIdsRequest
  ): Promise<[result: GetEstimatedPositionByKeywordIdsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetEstimatedBidByKeywordsAsync(
    getEstimatedBidByKeywordsRequest: GetEstimatedBidByKeywordsRequest
  ): Promise<[result: GetEstimatedBidByKeywordsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetEstimatedPositionByKeywordsAsync(
    getEstimatedPositionByKeywordsRequest: GetEstimatedPositionByKeywordsRequest
  ): Promise<[result: GetEstimatedPositionByKeywordsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetBidLandscapeByAdGroupIdsAsync(
    getBidLandscapeByAdGroupIdsRequest: GetBidLandscapeByAdGroupIdsRequest
  ): Promise<[result: GetBidLandscapeByAdGroupIdsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetBidLandscapeByKeywordIdsAsync(
    getBidLandscapeByKeywordIdsRequest: GetBidLandscapeByKeywordIdsRequest
  ): Promise<[result: GetBidLandscapeByKeywordIdsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetHistoricalKeywordPerformanceAsync(
    getHistoricalKeywordPerformanceRequest: GetHistoricalKeywordPerformanceRequest
  ): Promise<[result: GetHistoricalKeywordPerformanceResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetHistoricalSearchCountAsync(
    getHistoricalSearchCountRequest: GetHistoricalSearchCountRequest
  ): Promise<[result: GetHistoricalSearchCountResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordCategoriesAsync(
    getKeywordCategoriesRequest: GetKeywordCategoriesRequest
  ): Promise<[result: GetKeywordCategoriesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordDemographicsAsync(
    getKeywordDemographicsRequest: GetKeywordDemographicsRequest
  ): Promise<[result: GetKeywordDemographicsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordLocationsAsync(
    getKeywordLocationsRequest: GetKeywordLocationsRequest
  ): Promise<[result: GetKeywordLocationsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SuggestKeywordsForUrlAsync(
    suggestKeywordsForUrlRequest: SuggestKeywordsForUrlRequest
  ): Promise<[result: SuggestKeywordsForUrlResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SuggestKeywordsFromExistingKeywordsAsync(
    suggestKeywordsFromExistingKeywordsRequest: SuggestKeywordsFromExistingKeywordsRequest
  ): Promise<[result: SuggestKeywordsFromExistingKeywordsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetAuctionInsightDataAsync(
    getAuctionInsightDataRequest: GetAuctionInsightDataRequest
  ): Promise<[result: GetAuctionInsightDataResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetDomainCategoriesAsync(
    getDomainCategoriesRequest: GetDomainCategoriesRequest
  ): Promise<[result: GetDomainCategoriesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  PutMetricDataAsync(
    putMetricDataRequest: PutMetricDataRequest
  ): Promise<[result: PutMetricDataResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordIdeaCategoriesAsync(
    getKeywordIdeaCategoriesRequest: GetKeywordIdeaCategoriesRequest
  ): Promise<[result: GetKeywordIdeaCategoriesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordIdeasAsync(
    getKeywordIdeasRequest: GetKeywordIdeasRequest
  ): Promise<[result: GetKeywordIdeasResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetKeywordTrafficEstimatesAsync(
    getKeywordTrafficEstimatesRequest: GetKeywordTrafficEstimatesRequest
  ): Promise<[result: GetKeywordTrafficEstimatesResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetAutoApplyOptInStatusAsync(
    getAutoApplyOptInStatusRequest: GetAutoApplyOptInStatusRequest
  ): Promise<[result: GetAutoApplyOptInStatusResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  SetAutoApplyOptInStatusAsync(
    setAutoApplyOptInStatusRequest: SetAutoApplyOptInStatusRequest
  ): Promise<[result: SetAutoApplyOptInStatusResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  GetPerformanceInsightsDetailDataByAccountIdAsync(
    getPerformanceInsightsDetailDataByAccountIdRequest: GetPerformanceInsightsDetailDataByAccountIdRequest
  ): Promise<
    [result: GetPerformanceInsightsDetailDataByAccountIdResponse, rawResponse: any, soapHeader: any, rawRequest: any]
  >;
  GetRecommendationsAsync(
    getRecommendationsRequest: GetRecommendationsRequest
  ): Promise<[result: GetRecommendationsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
  TagRecommendationsAsync(
    tagRecommendationsRequest: TagRecommendationsRequest
  ): Promise<[result: TagRecommendationsResponse, rawResponse: any, soapHeader: any, rawRequest: any]>;
}

/** Create AdInsightServiceClient */
export function createClientAsync(...args: Parameters<typeof soapCreateClientAsync>): Promise<AdInsightServiceClient> {
  return soapCreateClientAsync(args[0], args[1], args[2]) as any;
}
