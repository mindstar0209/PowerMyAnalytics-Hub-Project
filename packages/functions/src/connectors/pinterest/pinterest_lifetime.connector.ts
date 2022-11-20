import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {toShortISO} from '../../../../shared/utils/date/date';

type PinterestLifetimeType = 'users' | 'pins' | 'boards';

const pinterestLifetimeDeleteFields = {
  users: ['id', 'image_medium_url', 'image_large_url', 'image_xlarge_url'],
  boards: ['id'],
  pins: [
    'id',
    'rich_metadata',
    'image_medium_size_pixels',
    'image_large_size_pixels',
    'image_square_size_pixels',
    'image_medium_size_points',
    'image_large_size_points',
    'image_square_size_points',
    'image_large_url',
    'image_square_url',
    'parent_pin',
    'video_signature',
    'dominant_color',
  ],
};

export interface PinterestLifetimeReportDataConfig extends ReportDataConfig {
  type: PinterestLifetimeType;
  page?: any;
}

export class PinterestLifetimeConnector extends DataConnector<
  PinterestAccount,
  PinterestOAuthProvider,
  PinterestLifetimeReportDataConfig
> {
  title = 'Pinterest Lifetime Analytics';
  wwwConnectorId = 'pinterest-lifetime-analytics';

  lifetimeReporting: any = {
    boards: ['date', ['board_id']],
    pins: ['date', ['pin_id']],
    users: ['date', [this.mainKey]],
  };

  tablesPriority = ['users', 'boards', 'pins'];

  dataStudioConfig = {
    sourceNames: ['PINTEREST_ANALYTICS'],
    appsScriptId: '1ebTic9SRIblNdjRnjjoK-ViWZu-qiH6pFmpDYgieUNjHlXR1-oySdZlS',
    deploymentId: 'AKfycbxiXKruNDXjm6zseIFlJ-hnqbpY-LjGufHCyl1ThFzqAslQTwfRJ8k',
    templateId: '46f52e67-327c-4199-afc2-4cfba70fcadf',
  };

  reportTypes: PinterestLifetimeType[] = ['users', 'pins', 'boards'];

  constructor() {
    super('pinterest_lifetime', new PinterestOAuthProvider());
    this.init();
  }

  async reportData(account: PinterestAccount, dateRange: DateRange, config: PinterestLifetimeReportDataConfig) {
    let req: DataResponse, res: any[] | any;

    const today = toShortISO(new Date());
    switch (config.type) {
      case 'users':
        req = await this.provider.request('v3/users/me/', account.token);
        res = req.data;

        res.created_at = new Date(res.created_at);

        pinterestLifetimeDeleteFields.users.forEach(f => delete res[f]);

        res.date = today;
        return new DataResponse([res], req.extras);
      case 'boards':
        req = await this.provider.request('v3/users/me/boards/feed/', account.token, {
          page_size: 150,
          ...config.page,
        });

        res = await Promise.all(
          req.data.map(async (datum: any) => {
            datum.date = today;
            datum.created_at = new Date(datum.created_at);
            datum.board_id = datum.id;
            delete datum.id;

            datum.url = datum.url ? 'https://www.pinterest.com' + datum.url : null;

            const board: any = (await this.provider.request(`v3/boards/${datum.board_id}/`, account.token)).data;
            datum.pin_count = board.pin_count;
            datum.follower_count = board.follower_count;
            datum.collaborator_count = board.collaborator_count;

            return datum;
          })
        );

        return new DataResponse(res, req.extras);
      case 'pins':
        req = await this.provider.request('v3/users/me/pins/', account.token, {
          page_size: 150,
          ...config.page,
        });

        res = req.data.map((datum: any) => {
          datum.date = today;
          datum.created_at = new Date(datum.created_at);
          datum.pin_id = datum.id;

          pinterestLifetimeDeleteFields.pins.forEach(f => delete datum[f]);

          return datum;
        });

        return new DataResponse(res, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
