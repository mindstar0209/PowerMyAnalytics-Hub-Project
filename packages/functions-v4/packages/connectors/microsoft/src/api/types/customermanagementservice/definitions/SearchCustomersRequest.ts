import {Predicates} from './Predicates';
import {DateRange} from './DateRange';
import {Ordering} from './Ordering';
import {PageInfo} from './PageInfo';

/** SearchCustomersRequest */
export interface SearchCustomersRequest {
  /** Predicates */
  Predicates?: Predicates;
  /** DateRange */
  DateRange?: DateRange;
  /** Ordering */
  Ordering?: Ordering;
  /** PageInfo */
  PageInfo?: PageInfo;
}
