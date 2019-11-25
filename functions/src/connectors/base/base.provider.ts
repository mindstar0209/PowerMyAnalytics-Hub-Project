import {ConnectorOAuthHandler} from './base.oauth';

export abstract class BaseProvider {
  abstract readonly oAuthHandler: ConnectorOAuthHandler;
  abstract readonly id: string;
  abstract readonly title: string;
  abstract readonly color: { base: string, contrast: string };
}
