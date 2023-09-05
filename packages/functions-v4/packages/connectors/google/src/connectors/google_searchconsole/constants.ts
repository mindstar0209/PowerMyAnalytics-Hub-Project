import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export const GoogleSearchConsoleAggregationTypes: Dictionary<string> = {
  'Url Impression': 'BY_PAGE',
  'Site Impression': 'BY_PROPERTY',
};

export const GoogleSearchConsoleSearchTypes: Dictionary<string> = {
  web: 'WEB',
  image: 'IMAGE',
  video: 'VIDEO',
  news: 'NEWS',
  discover: 'DISCOVER',
  'google news': 'GOOGLE_NEWS',
};
