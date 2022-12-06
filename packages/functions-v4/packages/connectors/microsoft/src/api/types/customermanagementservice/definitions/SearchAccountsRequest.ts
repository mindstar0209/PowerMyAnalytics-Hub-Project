import {Predicates} from './Predicates';
import {Ordering} from './Ordering';
import {PageInfo} from './PageInfo';
import {ReturnAdditionalFields} from './ReturnAdditionalFields';

/** SearchAccountsRequest */
export interface SearchAccountsRequest {
  /** Predicates */
  Predicates?: Predicates;
  /** Ordering */
  Ordering?: Ordering;
  /** PageInfo */
  PageInfo?: PageInfo;
  /** ReturnAdditionalFields */
  ReturnAdditionalFields?: ReturnAdditionalFields;
}
