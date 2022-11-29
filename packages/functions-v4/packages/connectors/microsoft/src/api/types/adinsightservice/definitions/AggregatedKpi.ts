import {Keywords1} from './Keywords1';

/**
 * AggregatedKpi
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface AggregatedKpi {
  /** Segments */
  Segments?: Keywords1;
  /** xs:double */
  ImpressionShare?: string;
  /** xs:double */
  OverlapRate?: string;
  /** xs:double */
  AveragePosition?: string;
  /** xs:double */
  AboveRate?: string;
  /** xs:double */
  TopOfPageRate?: string;
  /** xs:double */
  OutrankingShare?: string;
  /** xs:double */
  AbsoluteTopOfPageRate?: string;
}
