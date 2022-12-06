import {OperationErrors} from './OperationErrors';

/**
 * PartialErrors
 * @targetNSAlias `q40`
 * @targetNamespace `https://bingads.microsoft.com/Customer/v13/Exception`
 */
export interface PartialErrors {
  /** ArrayOfOperationError[] */
  ArrayOfOperationError?: Array<OperationErrors>;
}
