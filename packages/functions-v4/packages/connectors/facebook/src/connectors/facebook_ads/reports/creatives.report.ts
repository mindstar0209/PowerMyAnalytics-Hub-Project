import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import * as url from 'url';
import {subsetFields} from '@pma-functions/shared/src/subset-fields/subset-fields';
import {creativesFields, FacebookAdsReportDataConfig} from '../constants';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {reportTypeFilter} from './util';

export class FacebookAdsCreativesReport extends DateInvariantConnectorReport<
  FacebookAdsAccount,
  FacebookAdsReportDataConfig
> {
  type = 'creatives';

  joins = {
    images: {isUnique: true, keys: ['image_hash']},
    ads: {
      isUnique: true,
      keys: ['creative_id'],
      extra: {
        adsets: {
          isUnique: true,
          keys: ['adset_id'],
        },
      },
    },
  };

  async report(account: FacebookAdsAccount, dateRange: DateRange, config: FacebookAdsReportDataConfig) {
    const client = FacebookAdsAuth.getClient(account);

    const fields = subsetFields(creativesFields, config.fields);
    const limit = (config.page ? config.page.limit : null) || 500;
    const after = config.page ? config.page.after || undefined : undefined;

    const creatives = await client.adCreatives(config.account, fields, {limit}, after);

    const report = creatives.data.map((d: any) => {
      if (d.id) {
        d.creative_id = d.id;
        delete d.id;
      }
      // For sponsored posts
      if (d.asset_feed_spec) {
        // #2182
        d.title = d.title
          ? d.title
          : d.asset_feed_spec.titles
          ? d.asset_feed_spec.titles[0]
            ? d.asset_feed_spec.titles[0].text
            : undefined
          : undefined;
        d.body = d.body
          ? d.body
          : d.asset_feed_spec.bodies
          ? d.asset_feed_spec.bodies[0]
            ? d.asset_feed_spec.bodies[0].text
            : undefined
          : undefined;
      }
      // figure out creative image hash
      if (!d.image_hash) {
        // #2347 and #2323
        if (d.object_story_spec) {
          if (d.object_story_spec.video_data) {
            d.image_hash = d.object_story_spec.video_data.image_hash;
          } else if (d.object_story_spec.link_data && d.object_story_spec.link_data.child_attachments) {
            d.image_hash = d.object_story_spec.link_data.child_attachments[0].image_hash;
          }
        }
        if (d.asset_feed_spec) {
          if (d.asset_feed_spec.images) {
            d.image_hash = d.asset_feed_spec.images[0].hash;
          }
          if (d.asset_feed_spec.videos) {
            // #2786
            d.image_url_old = d.asset_feed_spec.videos[0].thumbnail_url;
          }
        }
      }
      // add post link
      if (d.effective_object_story_id) {
        // #2443
        const [page, post] = d.effective_object_story_id.split('_');
        d.link_to_post = `https://www.facebook.com/${page}/posts/${post}/`;
      }
      this.creativeUTMParams(d);
      return d;
    });

    return new DataResponse(report, creatives.extras);
  }

  creativeUTMParams(d: any): void {
    // Do UTM Params
    const allParams = [];
    d.destination_url = d.link_url; // trying to figure out the destination URL

    // For sponsored posts
    if (d.asset_feed_spec) {
      if (d.asset_feed_spec.link_urls) {
        d.asset_feed_spec.link_urls.forEach(({website_url}: any) => {
          if (website_url) {
            d.destination_url = d.destination_url || website_url;

            d.website_url = (d.website_url ? d.website_url + ', ' : '') + website_url;
            allParams.push(new url.URLSearchParams(url.parse(website_url).query as string));
          }
        });
      }
      delete d.asset_feed_spec;
    }

    // For Instagram stories
    if (d.object_story_spec) {
      const linkData = d.object_story_spec.link_data;
      if (linkData) {
        if (linkData.child_attachments) {
          linkData.child_attachments.forEach(({link}: any) => {
            if (link) {
              d.destination_url = d.destination_url || link; // if not defined yet update with this value

              d.child_attachments = (d.child_attachments ? d.child_attachments + ', ' : '') + link;
              allParams.push(new url.URLSearchParams(url.parse(link).query as string));
            }
          });
        }
        if (linkData.link) {
          d.destination_url = d.destination_url || linkData.link;

          d.story_link = (d.story_link ? d.story_link + ', ' : '') + linkData.link;
          allParams.push(new url.URLSearchParams(url.parse(linkData.link).query as string));
        }
      }
      if (
        d.object_story_spec.video_data &&
        d.object_story_spec.video_data.call_to_action &&
        d.object_story_spec.video_data.call_to_action.value
      ) {
        const link = d.object_story_spec.video_data.call_to_action.value.link;
        if (link) {
          d.destination_url = d.destination_url || link;

          d.story_video_link = link;
          allParams.push(new url.URLSearchParams(url.parse(link).query as string));
        }
      }
      delete d.object_story_spec;
    }

    // For URL Tags
    if (d.url_tags) {
      allParams.push(new url.URLSearchParams(d.url_tags));
    }

    d.utm = this.urlParamsUTM(allParams);
    return d.utm;
  }

  urlParamsUTM(params: any[]) {
    const utm: Dictionary<string | null> = {};
    params.forEach(urlParams => {
      utm.source = utm.source || urlParams.get('utm_source') || null;
      utm.medium = utm.medium || urlParams.get('utm_medium') || null;
      utm.campaign = utm.campaign || urlParams.get('utm_campaign') || null;
      utm.content = utm.content || urlParams.get('utm_content') || null;
      utm.term = utm.term || urlParams.get('utm_term') || null;
    });
    return utm;
  }

  queries(account: FacebookAdsAccount) {
    return (account.accounts || []).map(a => ({account: a.id}));
  }

  filters(config: FacebookAdsReportDataConfig): ReportFilter | undefined {
    return reportTypeFilter(config);
  }
}
