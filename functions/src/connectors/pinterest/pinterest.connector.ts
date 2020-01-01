import {AsyncDataResponse, DataConnector, defaultConfigAccountField, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {WalmartAccount} from '../walmart/walmart.oauth';
import {subsetFields} from '../../utils/subset-fields/subset-fields';

type PinterestType = 'users' | 'pins' | 'boards';
const pinterestTypes: PinterestType[] = ['users', 'pins', 'boards'];

const pinterestFields = {
  users: ['first_name', 'counts', 'id', 'image', 'created_at', 'bio', 'account_type', 'last_name', 'url', 'username'],
  pins: ['id', 'link', 'note', 'url', 'image', 'created_at', 'counts', 'original_link', 'color', 'board', 'metadata', 'media', 'attribution'],
  boards: ['id', 'name', 'url', 'description', 'image', 'privacy', 'created_at', 'counts', 'reason']
};

interface PinterestReportDataConfig extends ReportDataConfig {
  type: PinterestType;
}

export class PinterestConnector extends DataConnector<PinterestAccount, PinterestOAuthProvider, PinterestReportDataConfig> {
  title = 'Pinterest';

  configMainKey = 'user_id';

  lifetimeReporting: any = {
    boards: ['date', ['board_id']],
    pins: ['date', ['pin_id']],
    users: ['date', [defaultConfigAccountField]]
  };

  dateRangeSensitive = false;

  appsScriptIds = ['1ebTic9SRIblNdjRnjjoK-ViWZu-qiH6pFmpDYgieUNjHlXR1-oySdZlS'];
  dataStudioDeployment = 'AKfycbzIHINVV9n225Eep9or9gUuZqtC978IL8e4ugckK56hcMyVR8YRjqqcpbkPgKyEW_UM'; // TODO

  constructor() {
    super('pinterest', new PinterestOAuthProvider());
  }

  async reportData(account: PinterestAccount, dateRange: DateRange, config: PinterestReportDataConfig): Promise<any[] | AsyncDataResponse> {
    let res;
    const fields = subsetFields(pinterestFields[config.type], config.fields).join(',');

    switch (config.type) {
      case 'users':
        res = await this.provider.request(`me/`, account.token, 'user', {
          fields
        });

        delete res.id;

        if (res.image) {
          const imageSize = Object.keys(res.image);
          if (imageSize.length > 0) {
            res.image = res.image[imageSize[0]].url;
          } else {
            delete res.image;
          }
        }

        return [{
          date: new Date(),
          ...res
        }];
      case 'pins':
      case 'boards':
        const singular = config.type.substr(0, config.type.length - 1); // type is plural.

        res = await this.provider.request(`me/${config.type}/`, account.token, 'entities', {
          fields,
          limit: 100
        });

        return res.map((datum: any) => {
          const id = datum.id;
          delete datum.id;

          if (datum.image) {
            const imageSize = Object.keys(datum.image);
            if (imageSize.length > 0) {
              datum.image = datum.image[imageSize[0]].url;
            } else {
              delete datum.image;
            }
          }

          return {[singular + '_id']: id, ...datum, date: new Date()};
        });
      default:
        throw new Error('Must supply type');
    }
  }

  async queries(account: WalmartAccount) {
    const configs = [{}];

    const tasks: Dictionary<Omit<PinterestReportDataConfig, keyof ReportDataConfig>[]> = {};
    pinterestTypes.forEach(t => tasks[t] = configs);

    return tasks;
  }
}
