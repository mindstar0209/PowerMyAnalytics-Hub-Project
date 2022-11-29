import {StartDate} from './StartDate';
import {Description} from './Description';
import {RootCauses} from './RootCauses';

/**
 * PerformanceInsightsDetail
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface PerformanceInsightsDetail {
  /** xs:long */
  EntityId?: string;
  /** EntityType|xs:string|Account,Campaign,AdGroup,Keyword */
  EntityType?: string;
  /** KPIType|xs:string|Impression,Click,Spend,Conversion */
  KPIType?: string;
  /** Date */
  Date?: StartDate;
  /** Description */
  Description?: Description;
  /** RootCauses */
  RootCauses?: RootCauses;
  /** Actions */
  Actions?: RootCauses;
}
