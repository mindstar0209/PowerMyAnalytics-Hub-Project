import {Predicates} from './Predicates';
import {Ordering} from './Ordering';
import {PageInfo} from './PageInfo';

/** SearchClientLinksRequest */
export interface SearchClientLinksRequest {
  /** Predicates */
  Predicates?: Predicates;
  /** Ordering */
  Ordering?: Ordering;
  /** PageInfo */
  PageInfo?: PageInfo;
}
