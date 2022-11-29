import {BatchError} from './BatchError';

/**
 * PartialErrors
 * @targetNSAlias `tns`
 * @targetNamespace `https://bingads.microsoft.com/AdInsight/v13`
 */
export interface PartialErrors {
  /** BatchError[] */
  BatchError?: Array<BatchError>;
}
