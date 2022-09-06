import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {__PROVIDER_NAME__Auth} from '../auth/__PROVIDER_TYPE__.auth';
import {__PROVIDER_NAME__Account} from '../__PROVIDER_TYPE__.account';

export class __PROVIDER_NAME__Provider extends Provider<__PROVIDER_NAME__Account> {
  type = '__PROVIDER_TYPE__';

  metadata = new Metadata(this.type, '__PROVIDER_TITLE__', __PROVIDER_COLOR__);
  auth = new __PROVIDER_NAME__Auth();
};