import {EstimatedPositions} from './EstimatedPositions';

/**
 * KeywordEstimatedPosition
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface KeywordEstimatedPosition {
  /** xs:string */
  Keyword?: string;
  /** EstimatedPositions */
  EstimatedPositions?: EstimatedPositions;
}
