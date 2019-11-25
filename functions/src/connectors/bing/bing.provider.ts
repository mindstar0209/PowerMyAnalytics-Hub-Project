import {BingOAuthHandler} from './bing.oauth';
import {BaseProvider} from '../base/base.provider';

export class MicrosoftProvider extends BaseProvider {
  oAuthHandler = new BingOAuthHandler();
  id = 'bing';
  title = 'Microsoft';
  color = {base: '#008373', contrast: 'white'};
}
