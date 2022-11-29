import {IdeaAttributes} from './IdeaAttributes';
import {SearchParameters} from './SearchParameters';

/** GetKeywordIdeasRequest */
export interface GetKeywordIdeasRequest {
  /** xs:boolean */
  ExpandIdeas?: string;
  /** IdeaAttributes */
  IdeaAttributes?: IdeaAttributes;
  /** SearchParameters */
  SearchParameters?: SearchParameters;
}
