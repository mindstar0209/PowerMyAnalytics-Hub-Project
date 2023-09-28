import {DateRange} from '@pma/shared/interfaces/date-range';
import {SnapchatAccount} from '../../../snapchat.account';
import {SnapchatAuth} from '../../../auth/snapchat.auth';
import * as url from 'url';
import {validateAdAccount} from './util';
import {SnapchatReportDataConfig} from '../constants';
import {SnapchatDimensionsBaseReport} from './_base.dimensions.report';

interface Utm {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  content?: string | null;
  term?: string | null;
}

export class SnapchatCreativesReport extends SnapchatDimensionsBaseReport {
  type = 'creatives';

  async report(account: SnapchatAccount, dateRange: DateRange, config: SnapchatReportDataConfig) {
    validateAdAccount(account, config.ad_account);

    const client = SnapchatAuth.getClient(account);

    // https://marketingapi.snapchat.com/docs/#get-all-creatives
    const req = await client.requestReports(this.type, config.page, config.ad_account);

    return req.map((entity: any) => {
      const fixed = entity['creative'];
      fixed.creative_id = fixed.id;
      fixed.creative_name = fixed.name;

      delete fixed.id;
      delete fixed.name;

      if ('composite_properties' in fixed) {
        delete fixed.composite_properties;
      }

      if ('collection_properties' in fixed) {
        fixed.destination_url = fixed.collection_properties.web_view_properties.url;
        // destination_url not always contains utm data. utm_source is required
        if (fixed.destination_url.indexOf('utm_source') > -1) {
          const params = new url.URLSearchParams(url.parse(fixed.destination_url).query || undefined);
          const utm: Utm = {};
          utm.source = params.get('utm_source');
          utm.medium = params.get('utm_medium');
          utm.campaign = params.get('utm_campaign');
          utm.content = params.get('utm_content');
          utm.term = params.get('utm_term');
          fixed.utm = utm;
        }
        delete fixed.web_view_properties;
      }

      return fixed;
    });
  }
}
