import {DataConnector, defaultConfigAccountField, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {WalmartAccount} from '../walmart/walmart.oauth';
import {subsetFields} from '../../utils/subset-fields/subset-fields';
import {DataResponse} from '../base/data-response/data-response';

type PinterestType = 'users' | 'pins' | 'boards';
const pinterestTypes: PinterestType[] = ['users', 'pins', 'boards'];

const pinterestFields = {
  users: ['first_name', 'counts', 'id', 'image', 'created_at', 'bio', 'account_type', 'last_name', 'url', 'username'],
  pins: ['id', 'link', 'note', 'url', 'image', 'created_at', 'counts', 'original_link', 'color', 'board', 'metadata', 'media', 'attribution'],
  boards: ['id', 'name', 'url', 'description', 'image', 'privacy', 'created_at', 'counts', 'reason']
};

interface PinterestReportDataConfig extends ReportDataConfig {
  type: PinterestType;
  page?: string;
}

export class PinterestConnector extends DataConnector<PinterestAccount, PinterestOAuthProvider, PinterestReportDataConfig> {
  title = 'Pinterest';

  lifetimeReporting: any = {
    boards: ['date', ['board_id']],
    pins: ['date', ['pin_id']],
    users: ['date', [defaultConfigAccountField]]
  };

  dateRangeSensitive = false;

  appsScriptIds = ['1ebTic9SRIblNdjRnjjoK-ViWZu-qiH6pFmpDYgieUNjHlXR1-oySdZlS'];
  dataStudioDeployment = 'AKfycbxiXKruNDXjm6zseIFlJ-hnqbpY-LjGufHCyl1ThFzqAslQTwfRJ8k';

  constructor() {
    super('pinterest', new PinterestOAuthProvider());
  }

  async reportData(account: PinterestAccount, dateRange: DateRange, config: PinterestReportDataConfig) {
    let req: DataResponse, res: any[] | any;
    const fields = subsetFields(pinterestFields[config.type], config.fields).join(',');

    switch (config.type) {
      case 'users':
        req = await this.provider.request(config.page || `me/`, account.token, {
          fields
        });

        res = req.data as any;
        delete res.id;

        if (res.image) {
          const imageSize = Object.keys(res.image);
          if (imageSize.length > 0) {
            res.image = res.image[imageSize[0]].url;
          } else {
            delete res.image;
          }
        }

        res.date = new Date();
        return new DataResponse([res], req.extras);
      case 'pins':
      case 'boards':
        const singular = config.type.substr(0, config.type.length - 1); // type is plural.

        req = await this.provider.request(config.page || `me/${config.type}/`, account.token, {
          fields,
          limit: 100
        });

        res = req.data.map((datum: any) => {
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

        return new DataResponse(res, req.extras);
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
