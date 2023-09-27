import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {PinterestAccount, PinterestOAuthProvider} from './pinterest.oauth';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {toShortISO} from '../../../../shared/utils/date/date';

type PinterestLifetimeType = 'users' | 'pins' | 'boards';

const pinterestLifetimeDeleteFields = {
  users: ['id'],
  boards: ['id', 'media'],
  pins: ['id', 'product_tags'],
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
    templateId: '99ff6994-1aaa-4192-9c1b-1f00f39dea67',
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
        // https://developers.pinterest.com/docs/api/v5/#operation/user_account/get
        req = await this.provider.request('user_account', account.token);
        res = req.data;

        // preserve legacy key names (v5 -> v3)
        res.full_name = res.business_name;
        delete res.business_name;
        res.image_small_url = res.profile_image;
        delete res.profile_image;
        res.profile_views = res.monthly_views;
        delete res.monthly_views;

        pinterestLifetimeDeleteFields.users.forEach(f => delete res[f]);

        res.date = today;
        return new DataResponse([res]);
      case 'boards':
        // https://developers.pinterest.com/docs/api/v5/#operation/boards/list
        req = await this.provider.request('boards', account.token, {
          page_size: 250,
          ...config.page,
        });

        res = req.data.items.map((datum: any) => {
          datum.date = today;

          datum.board_id = datum.id;

          // preserve legacy key names (v5 -> v3)
          datum.created_at = new Date(datum.created_at);
          datum.board_order_modified_at = new Date(datum.board_pins_modified_at);
          datum.url = datum.owner
            ? `https://www.pinterest.com/${datum.owner.username}/${encodeURIComponent(datum.name)}`
            : null; // datum.url is missing in v5, this is a try to figure it out
          datum.image_thumbnail_url = datum.media?.image_cover_url;

          pinterestLifetimeDeleteFields.boards.forEach(f => delete datum[f]);

          return datum;
        });

        return new DataResponse(res, req.extras);
      case 'pins':
        // https://developers.pinterest.com/docs/api/v5/#operation/pins/list
        req = await this.provider.request('pins', account.token, {
          page_size: 250,
          ...config.page,
        });

        res = req.data.items.map((datum: any) => {
          datum.date = today;
          datum.created_at = new Date(datum.created_at);
          datum.pin_id = datum.id;

          // preserve legacy key names (v5 -> v3)
          datum.shareable_url = `https://www.pinterest.com/pin/${datum.id}/`;
          datum.image_medium_url = datum.media
            ? datum.media.images
              ? Object.values<any>(datum.media.images)[0].url
              : undefined
            : undefined;

          pinterestLifetimeDeleteFields.pins.forEach(f => delete datum[f]);

          return datum;
        });

        return new DataResponse(res, req.extras);
      default:
        throw new Error('Must supply type');
    }
  }
}
