import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import * as url from 'url';
import {validateAdAccount} from './util';
import {SnapchatDimensionsReportDataConfig} from '../constants';
import {SnapchatBaseDimensionsReport} from './_base.dimensions.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export class SnapchatCreativesReport extends SnapchatBaseDimensionsReport {
  type = 'creatives';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatDimensionsReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-creatives
    const creatives = await client.requestReports(this.type, config.ad_account, config.page);

    const report = creatives.data.map((entity: any) => {
      const fixed = entity['creative'];
      fixed.creative_id = fixed.id;
      fixed.creative_name = fixed.name;

      delete fixed.id;
      delete fixed.name;

      if ('composite_properties' in fixed) {
        delete fixed.composite_properties;
      }

      const utm: any = {};
      if ('web_view_properties' in fixed) {
        fixed.destination_url = fixed.web_view_properties.url;
        // destination_url not always contains utm data. utm_source is required
        if (fixed.destination_url.indexOf('utm_source') > -1) {
          const params = new url.URLSearchParams(url.parse(fixed.destination_url).query || undefined);
          utm.source = params.get('utm_source');
          utm.medium = params.get('utm_medium');
          utm.campaign = params.get('utm_campaign');
          utm.content = params.get('utm_content');
          utm.term = params.get('utm_term');
        }
        delete fixed.web_view_properties;
      }

      return {...fixed, utm};
    });

    return new DataResponse(report, creatives.extras);
  }
}
