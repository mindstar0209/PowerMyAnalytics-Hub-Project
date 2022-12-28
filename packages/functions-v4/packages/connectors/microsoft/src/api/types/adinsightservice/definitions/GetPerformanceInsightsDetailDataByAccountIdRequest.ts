import {StartDate} from './StartDate';

/** GetPerformanceInsightsDetailDataByAccountIdRequest */
export interface GetPerformanceInsightsDetailDataByAccountIdRequest {
  /** EntityType|xs:string|Account,Campaign,AdGroup,Keyword */
  EntityType?: string;
  /** StartDate */
  StartDate?: StartDate;
  /** EndDate */
  EndDate?: StartDate;
}
