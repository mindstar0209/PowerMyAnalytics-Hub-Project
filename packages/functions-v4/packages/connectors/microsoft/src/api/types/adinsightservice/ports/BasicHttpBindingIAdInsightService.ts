import {GetBidOpportunitiesRequest} from '../definitions/GetBidOpportunitiesRequest';
import {GetBidOpportunitiesResponse} from '../definitions/GetBidOpportunitiesResponse';
import {GetBudgetOpportunitiesRequest} from '../definitions/GetBudgetOpportunitiesRequest';
import {GetBudgetOpportunitiesResponse} from '../definitions/GetBudgetOpportunitiesResponse';
import {GetKeywordOpportunitiesRequest} from '../definitions/GetKeywordOpportunitiesRequest';
import {GetKeywordOpportunitiesResponse} from '../definitions/GetKeywordOpportunitiesResponse';
import {GetEstimatedBidByKeywordIdsRequest} from '../definitions/GetEstimatedBidByKeywordIdsRequest';
import {GetEstimatedBidByKeywordIdsResponse} from '../definitions/GetEstimatedBidByKeywordIdsResponse';
import {GetEstimatedPositionByKeywordIdsRequest} from '../definitions/GetEstimatedPositionByKeywordIdsRequest';
import {GetEstimatedPositionByKeywordIdsResponse} from '../definitions/GetEstimatedPositionByKeywordIdsResponse';
import {GetEstimatedBidByKeywordsRequest} from '../definitions/GetEstimatedBidByKeywordsRequest';
import {GetEstimatedBidByKeywordsResponse} from '../definitions/GetEstimatedBidByKeywordsResponse';
import {GetEstimatedPositionByKeywordsRequest} from '../definitions/GetEstimatedPositionByKeywordsRequest';
import {GetEstimatedPositionByKeywordsResponse} from '../definitions/GetEstimatedPositionByKeywordsResponse';
import {GetBidLandscapeByAdGroupIdsRequest} from '../definitions/GetBidLandscapeByAdGroupIdsRequest';
import {GetBidLandscapeByAdGroupIdsResponse} from '../definitions/GetBidLandscapeByAdGroupIdsResponse';
import {GetBidLandscapeByKeywordIdsRequest} from '../definitions/GetBidLandscapeByKeywordIdsRequest';
import {GetBidLandscapeByKeywordIdsResponse} from '../definitions/GetBidLandscapeByKeywordIdsResponse';
import {GetHistoricalKeywordPerformanceRequest} from '../definitions/GetHistoricalKeywordPerformanceRequest';
import {GetHistoricalKeywordPerformanceResponse} from '../definitions/GetHistoricalKeywordPerformanceResponse';
import {GetHistoricalSearchCountRequest} from '../definitions/GetHistoricalSearchCountRequest';
import {GetHistoricalSearchCountResponse} from '../definitions/GetHistoricalSearchCountResponse';
import {GetKeywordCategoriesRequest} from '../definitions/GetKeywordCategoriesRequest';
import {GetKeywordCategoriesResponse} from '../definitions/GetKeywordCategoriesResponse';
import {GetKeywordDemographicsRequest} from '../definitions/GetKeywordDemographicsRequest';
import {GetKeywordDemographicsResponse} from '../definitions/GetKeywordDemographicsResponse';
import {GetKeywordLocationsRequest} from '../definitions/GetKeywordLocationsRequest';
import {GetKeywordLocationsResponse} from '../definitions/GetKeywordLocationsResponse';
import {SuggestKeywordsForUrlRequest} from '../definitions/SuggestKeywordsForUrlRequest';
import {SuggestKeywordsForUrlResponse} from '../definitions/SuggestKeywordsForUrlResponse';
import {SuggestKeywordsFromExistingKeywordsRequest} from '../definitions/SuggestKeywordsFromExistingKeywordsRequest';
import {SuggestKeywordsFromExistingKeywordsResponse} from '../definitions/SuggestKeywordsFromExistingKeywordsResponse';
import {GetAuctionInsightDataRequest} from '../definitions/GetAuctionInsightDataRequest';
import {GetAuctionInsightDataResponse} from '../definitions/GetAuctionInsightDataResponse';
import {GetDomainCategoriesRequest} from '../definitions/GetDomainCategoriesRequest';
import {GetDomainCategoriesResponse} from '../definitions/GetDomainCategoriesResponse';
import {PutMetricDataRequest} from '../definitions/PutMetricDataRequest';
import {PutMetricDataResponse} from '../definitions/PutMetricDataResponse';
import {GetKeywordIdeaCategoriesRequest} from '../definitions/GetKeywordIdeaCategoriesRequest';
import {GetKeywordIdeaCategoriesResponse} from '../definitions/GetKeywordIdeaCategoriesResponse';
import {GetKeywordIdeasRequest} from '../definitions/GetKeywordIdeasRequest';
import {GetKeywordIdeasResponse} from '../definitions/GetKeywordIdeasResponse';
import {GetKeywordTrafficEstimatesRequest} from '../definitions/GetKeywordTrafficEstimatesRequest';
import {GetKeywordTrafficEstimatesResponse} from '../definitions/GetKeywordTrafficEstimatesResponse';
import {GetAutoApplyOptInStatusRequest} from '../definitions/GetAutoApplyOptInStatusRequest';
import {GetAutoApplyOptInStatusResponse} from '../definitions/GetAutoApplyOptInStatusResponse';
import {SetAutoApplyOptInStatusRequest} from '../definitions/SetAutoApplyOptInStatusRequest';
import {SetAutoApplyOptInStatusResponse} from '../definitions/SetAutoApplyOptInStatusResponse';
import {GetPerformanceInsightsDetailDataByAccountIdRequest} from '../definitions/GetPerformanceInsightsDetailDataByAccountIdRequest';
import {GetPerformanceInsightsDetailDataByAccountIdResponse} from '../definitions/GetPerformanceInsightsDetailDataByAccountIdResponse';
import {GetRecommendationsRequest} from '../definitions/GetRecommendationsRequest';
import {GetRecommendationsResponse} from '../definitions/GetRecommendationsResponse';
import {TagRecommendationsRequest} from '../definitions/TagRecommendationsRequest';
import {TagRecommendationsResponse} from '../definitions/TagRecommendationsResponse';

export interface BasicHttpBindingIAdInsightService {
  GetBidOpportunities(
    getBidOpportunitiesRequest: GetBidOpportunitiesRequest,
    callback: (
      err: any,
      result: GetBidOpportunitiesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetBudgetOpportunities(
    getBudgetOpportunitiesRequest: GetBudgetOpportunitiesRequest,
    callback: (
      err: any,
      result: GetBudgetOpportunitiesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetKeywordOpportunities(
    getKeywordOpportunitiesRequest: GetKeywordOpportunitiesRequest,
    callback: (
      err: any,
      result: GetKeywordOpportunitiesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetEstimatedBidByKeywordIds(
    getEstimatedBidByKeywordIdsRequest: GetEstimatedBidByKeywordIdsRequest,
    callback: (
      err: any,
      result: GetEstimatedBidByKeywordIdsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetEstimatedPositionByKeywordIds(
    getEstimatedPositionByKeywordIdsRequest: GetEstimatedPositionByKeywordIdsRequest,
    callback: (
      err: any,
      result: GetEstimatedPositionByKeywordIdsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetEstimatedBidByKeywords(
    getEstimatedBidByKeywordsRequest: GetEstimatedBidByKeywordsRequest,
    callback: (
      err: any,
      result: GetEstimatedBidByKeywordsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetEstimatedPositionByKeywords(
    getEstimatedPositionByKeywordsRequest: GetEstimatedPositionByKeywordsRequest,
    callback: (
      err: any,
      result: GetEstimatedPositionByKeywordsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetBidLandscapeByAdGroupIds(
    getBidLandscapeByAdGroupIdsRequest: GetBidLandscapeByAdGroupIdsRequest,
    callback: (
      err: any,
      result: GetBidLandscapeByAdGroupIdsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetBidLandscapeByKeywordIds(
    getBidLandscapeByKeywordIdsRequest: GetBidLandscapeByKeywordIdsRequest,
    callback: (
      err: any,
      result: GetBidLandscapeByKeywordIdsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetHistoricalKeywordPerformance(
    getHistoricalKeywordPerformanceRequest: GetHistoricalKeywordPerformanceRequest,
    callback: (
      err: any,
      result: GetHistoricalKeywordPerformanceResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetHistoricalSearchCount(
    getHistoricalSearchCountRequest: GetHistoricalSearchCountRequest,
    callback: (
      err: any,
      result: GetHistoricalSearchCountResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetKeywordCategories(
    getKeywordCategoriesRequest: GetKeywordCategoriesRequest,
    callback: (
      err: any,
      result: GetKeywordCategoriesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetKeywordDemographics(
    getKeywordDemographicsRequest: GetKeywordDemographicsRequest,
    callback: (
      err: any,
      result: GetKeywordDemographicsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetKeywordLocations(
    getKeywordLocationsRequest: GetKeywordLocationsRequest,
    callback: (
      err: any,
      result: GetKeywordLocationsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  SuggestKeywordsForUrl(
    suggestKeywordsForUrlRequest: SuggestKeywordsForUrlRequest,
    callback: (
      err: any,
      result: SuggestKeywordsForUrlResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  SuggestKeywordsFromExistingKeywords(
    suggestKeywordsFromExistingKeywordsRequest: SuggestKeywordsFromExistingKeywordsRequest,
    callback: (
      err: any,
      result: SuggestKeywordsFromExistingKeywordsResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetAuctionInsightData(
    getAuctionInsightDataRequest: GetAuctionInsightDataRequest,
    callback: (
      err: any,
      result: GetAuctionInsightDataResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetDomainCategories(
    getDomainCategoriesRequest: GetDomainCategoriesRequest,
    callback: (
      err: any,
      result: GetDomainCategoriesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  PutMetricData(
    putMetricDataRequest: PutMetricDataRequest,
    callback: (err: any, result: PutMetricDataResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetKeywordIdeaCategories(
    getKeywordIdeaCategoriesRequest: GetKeywordIdeaCategoriesRequest,
    callback: (
      err: any,
      result: GetKeywordIdeaCategoriesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetKeywordIdeas(
    getKeywordIdeasRequest: GetKeywordIdeasRequest,
    callback: (err: any, result: GetKeywordIdeasResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  GetKeywordTrafficEstimates(
    getKeywordTrafficEstimatesRequest: GetKeywordTrafficEstimatesRequest,
    callback: (
      err: any,
      result: GetKeywordTrafficEstimatesResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetAutoApplyOptInStatus(
    getAutoApplyOptInStatusRequest: GetAutoApplyOptInStatusRequest,
    callback: (
      err: any,
      result: GetAutoApplyOptInStatusResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  SetAutoApplyOptInStatus(
    setAutoApplyOptInStatusRequest: SetAutoApplyOptInStatusRequest,
    callback: (
      err: any,
      result: SetAutoApplyOptInStatusResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetPerformanceInsightsDetailDataByAccountId(
    getPerformanceInsightsDetailDataByAccountIdRequest: GetPerformanceInsightsDetailDataByAccountIdRequest,
    callback: (
      err: any,
      result: GetPerformanceInsightsDetailDataByAccountIdResponse,
      rawResponse: any,
      soapHeader: any,
      rawRequest: any
    ) => void
  ): void;
  GetRecommendations(
    getRecommendationsRequest: GetRecommendationsRequest,
    callback: (err: any, result: GetRecommendationsResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
  TagRecommendations(
    tagRecommendationsRequest: TagRecommendationsRequest,
    callback: (err: any, result: TagRecommendationsResponse, rawResponse: any, soapHeader: any, rawRequest: any) => void
  ): void;
}
