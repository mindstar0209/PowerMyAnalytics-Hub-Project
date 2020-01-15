import {OAuthConnector, ProfileObj} from '../services/oAuthConnector';
import fetch from 'node-fetch';
import {ZohoSubscriptionManager} from '../services/zohoSubscriptionManager';
import {ConfigItem} from '../helpers/group-configs';
import {subsetFields} from '../helpers/subset-fields';
import {queryString} from '../helpers/query-string';
import * as moment from 'moment-timezone';
import * as util from 'util';
import {BadRequestError} from '../helpers/errors';
import * as url from 'url';

const snapchatTypes = ['campaigns', 'adsquads', 'ads', 'creatives', 'stats', 'stats_geo', 'stats_gender', 'stats_age_bucket'];

export class Snapchat extends OAuthConnector {
  title = 'Snapchat';
  baseTitle = 'Snapchat';
  color = {
    base: '#fffc00',
    contrast: 'black'
  };

  configMainKey = 'ad_account';
  dateInvariant = new Set(['campaigns', 'adsquads', 'ads', 'creatives']);
  dateRangeExclusive = new Set(['stats']);

  timeTravel = {
    stats_geo: ['date', ['campaign_id', 'country', 'region']],
    stats_gender: ['date', ['campaign_id', 'gender']],
    stats_age_bucket: ['date', ['campaign_id', 'age_bucket']]
  };

  dateSensitive = {
    campaigns: null,
    adsquads: null,
    ads: null,
    stats: 31,
    stats_geo: null,
    stats_gender: null,
    stats_age_bucket: null
  };

  tablesPriority = ['campaigns', 'adsquads', 'ads', 'stats'];
  tablesJoin = {
    stats: {
      ads: {
        keys: ['ad_id'],
        extra: {
          adsquads: {
            keys: ['ad_squad_id'],
            extra: {
              campaigns: {
                keys: ['campaign_id']
              }
            }
          },
          creatives: {
            keys: ['creative_id']
          }
        }
      }
    },
    ads: {
      adsquads: {
        keys: ['ad_squad_id'],
        extra: {
          campaigns: {
            keys: ['campaign_id']
          }
        }
      },
      creatives: {
        keys: ['creative_id']
      }
    },
    adsquads: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_geo: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_gender: {
      campaigns: {
        keys: ['campaign_id']
      }
    },
    stats_age_bucket: {
      campaigns: {
        keys: ['campaign_id']
      }
    }
  };

  googleAnalyticsConfig = {
    date: [this.dateColumn],
    source: ['utm_source'],
    medium: ['utm_medium'],
    campaign: ['utm_campaign', 'campaign_name'],
    adContent: ['utm_content', 'ad_squad_name'],
    // adwordsCampaignID: ['campaign_eid'],
    // adwordsCriteriaID: ['ad_eid'],
    adDestinationUrl: ['destination_url'],
    adCost: ['spend'],
    adClicks: ['swipes'],
    impressions: ['impressions']
  };

  apiURL: string = 'https://adsapi.snapchat.com/v1/';

  appsScriptIds = ['1ot7Vz9_u-udvcEKbmUMdhpxS-5jHqiZlaT9RTf_B9ZoKaLxLwwWTUAMJ'];

  constructor(ref, zoho: ZohoSubscriptionManager) {
    super(ref, zoho, 'snapchat');
  }

  async configData(userKey, accountId, profile, token): Promise<Array<ConfigItem>> {
    const adAccounts = await this.accounts(token.token.access_token);

    // update database with ad accounts with list of campaigns ids
    const reducedAdAccounts = await Promise.all(adAccounts.map(async a => {
      let campaigns;
      try {
        campaigns = await this.campaigns(token.token.access_token, a.id);
      } catch (e) { // weird error for some adAccounts
        console.error(e);
        console.error(a.id)
      }

      // ACTIVE campaigns get null in dates params
      const reducedCampaigns = campaigns ? campaigns.map(c => {
        return c.campaign.status === 'PAUSED' ? {
          campaign_id: c.campaign.id,
          changed: c.campaign.updated_at,
          start: c.campaign.start_time
        } : {campaign_id: c.campaign.id, changed: null, start: null};
      }) : [];

      return {...a, campaigns: reducedCampaigns};
    }));

    await this.accountRef(userKey, accountId).child('adAccounts').set(reducedAdAccounts);
    return [{
      type: 'SELECT_SINGLE',
      name: 'ad_account',
      displayName: 'Ad Accounts',
      helpText: 'Select the ad account you want to report on',
      options: reducedAdAccounts.filter(a => a.campaigns.length > 0).map(a => ({
        label: `${a.name} - ${a.organization_name} (${a.campaigns.length} campaigns)`,
        value: a.id
      }))
    }]
  }

  async schema(req, res) {
    const schema = await super.schema(req, res);

    if (req && req.headers.authorization) {
      const config = JSON.parse(req.query.config);

      const relevantAccountId = config[this.configMainKey];

      console.log('relevantAccountId', relevantAccountId);

      const accounts = await this.getServiceToken(req, res);

      const account = accounts
        .map(([accountId, profile, token]) => profile.adAccounts)
        .reduce((a, b) => a.concat(b), [])
        .find(adAccount => adAccount.id === relevantAccountId);

      if (account) {
        const currency = account.currency;
        console.log('Profile Currency', currency);

        schema.forEach(f => {
          if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
            f.semantics.semanticType = `CURRENCY_${currency}`
          }
        });
      }
    }

    return schema;
  }

  async request(path: string, access_token: string, type: string, other_params: any = {}, isPaging: boolean = false) {
    const reqUrl = isPaging ? path : this.apiURL + path + '?' + queryString(other_params);

    console.info('Requesting Snapchat', reqUrl, access_token);

    const res = await fetch(reqUrl, {headers: {'authorization': 'Bearer ' + access_token}});

    const json = await res.json();

    if (!res.ok) {
      console.error(json);
      throw new Error(json.code + ': ' + json.message);
    }

    // pagination
    if (json.paging && json.paging.next_link) {
      console.log('in pagination');
      const next = await this.request(json.paging.next_link, access_token, type, {}, true);
      json[type] = json[type].concat(next[type]);
    }

    return json;
  }

  async profile(token) {
    const profile = (await this.request('me', token.access_token, 'profile')).me;
    return {
      id: profile.id,
      organization_id: profile.organization_id,
      name: profile.display_name,
      email: profile.email,
    }
  }

  id(profile: ProfileObj) {
    return profile.id;
  }

  async accounts(access_token: string): Promise<Array<any>> {
    const organizations = (await this.request(`me/organizations`, access_token, 'organizations')).organizations;

    const reducedOrganizations = organizations.map(org => ({
      organization_id: org.organization.id,
      organization_name: org.organization.name
    }));

    const accounts: any = await Promise.all(reducedOrganizations.map(async org => {
      const adAccounts = (await this.request(`organizations/${org.organization_id}/adaccounts`, access_token, 'adaccounts', {
        limit: 1000
      })).adaccounts;

      return adAccounts.filter(a => a.adaccount.status === 'ACTIVE').map(account => {
        return {
          ...org,
          ...account.adaccount
        }
      });
    }));

    return accounts.reduce((a, b) => a.concat(b), []);
  }

  async campaigns(access_token: string, adAccount: string) {
    const res = await this.request(`adaccounts/${adAccount}/campaigns`, access_token, 'campaigns', {
      limit: 1000
    });

    return res.campaigns;
  }

  buildData(res) {
    const report = [];
    res.forEach(resByCampaign => {
      const resByAd = resByCampaign.timeseries_stats[0].timeseries_stat.breakdown_stats.ad;
      resByAd.forEach(ad => {
        const data = ad.timeseries;
        data.forEach(datum => {
          const stats = datum.stats;
          const spend = stats.spend / 1000000;
          const conversion_purchases_value = stats.conversion_purchases_value / 1000000;
          delete stats.spend;
          delete stats.conversion_purchases_value;

          report.push({
            date: datum.start_time,
            ad_id: ad.id,
            spend,
            conversion_purchases_value,
            ...stats
          })
        })
      })
    });

    return report;
  }

  buildDataLifetime(res) {
    const report = [];
    res.forEach(campaign => {
      const campaign_id = campaign.lifetime_stats[0].lifetime_stat.id;
      const data = campaign.lifetime_stats[0].lifetime_stat.dimension_stats;
      data.forEach(datum => {
        const spend = datum.spend / 1000000;
        delete datum.spend;

        report.push({
          date: new Date(),
          campaign_id,
          spend,
          ...datum
        })
      })
    });

    return report;
  }

  buildDataGeoLifetime(res) {
    const report = [];
    res.forEach(campaign => {
      const campaign_id = campaign.lifetime_stats[0].lifetime_stat.id;
      const data = campaign.lifetime_stats[0].lifetime_stat.dimension_stats;
      data.forEach(datum => {
        datum.country = datum.country.toUpperCase();
        datum.region = `${datum.country}-${datum.region.toUpperCase()}`;

        const spend = datum.spend / 1000000;
        delete datum.spend;

        report.push({
          date: new Date(),
          campaign_id,
          spend,
          ...datum
        })
      })
    });

    return report;
  }

  async liveData(userKey: string, accountId: string, dateRange: { start, end },
                 config: { type: 'campaigns' | 'adsquads' | 'ads' | 'creatives' | 'stats' | 'stats_geo' | 'stats_gender' | 'stats_age_bucket', ad_account: string, fields?: string[] }) {
    console.info('liveData', userKey, accountId, dateRange, config);

    const [profile, token] = await this.getServiceAccountToken(userKey, accountId);
    const accessToken = token.token.access_token;

    // use adAccount timezone
    const timezone = profile.adAccounts.find(account => account.id === config.ad_account).timezone;
    const start = moment.tz(dateRange.start.toISOString().substr(0, 10), timezone).format();
    const end = moment.tz(dateRange.end.toISOString().substr(0, 10), timezone).format();

    // array of account's campaigns
    const campaigns = profile.adAccounts.find(a => a.id === config.ad_account).campaigns;
    if (!campaigns) {
      throw new BadRequestError('Your connected account has no campaigns to report on');
    }

    let res, campaignsToReport;
    switch (config.type) {
      case 'campaigns':
        res = await this.campaigns(accessToken, config.ad_account);

        return res.map(entity => {
          const fixed = entity['campaign'];
          fixed.campaign_id = fixed.id;
          fixed.campaign_name = fixed.name;
          fixed.campaign_daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null; // name changed because of join - common field with adsquads
          fixed.lifetime_spend_cap = fixed.lifetime_spend_cap_micro ? fixed.lifetime_spend_cap_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.daily_budget_micro;
          delete fixed.lifetime_spend_cap_micro;
          delete fixed.ad_account_id; // got 'ad_account' from config

          return fixed;
        });
      case 'adsquads':
        res = (await this.request(`adaccounts/${config.ad_account}/adsquads`, accessToken, 'adsquads', {
          limit: 1000
        })).adsquads;

        return res.map(entity => {
          const fixed = entity['adsquad'];
          fixed.ad_squad_id = fixed.id;
          fixed.ad_squad_name = fixed.name;
          fixed.daily_budget = fixed.daily_budget_micro ? fixed.daily_budget_micro / 1000000 : null;
          fixed.bid = fixed.bid_micro ? fixed.bid_micro / 1000000 : null;
          delete fixed.id;
          delete fixed.name;
          delete fixed.daily_budget_micro;
          delete fixed.bid_micro;

          if ('targeting' in fixed) {
            delete fixed.targeting;
          }

          return fixed;
        });
      case 'ads':
        res = (await this.request(`adaccounts/${config.ad_account}/ads`, accessToken, 'ads', {
          limit: 1000
        })).ads;

        return res.map(entity => {
          const fixed = entity['ad'];
          fixed.ad_id = fixed.id;
          fixed.ad_name = fixed.name;
          delete fixed.id;
          delete fixed.name;

          if ('review_status_reasons' in fixed) {
            fixed.review_status_reasons = fixed.review_status_reasons.join(' ');
          }

          return fixed;
        });
      case 'creatives':
        res = (await this.request(`adaccounts/${config.ad_account}/creatives`, accessToken, 'creatives', {
          limit: 1000
        })).creatives;

        return res.map(entity => {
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
              const params = new url.URLSearchParams(url.parse(fixed.destination_url).query);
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
      case 'stats': // stats in ads level. join with tables campaigns and adsquads to get other levels
        // find relevant campaigns
        campaignsToReport = campaigns.filter(c => !c.changed // ACTIVE campaigns
          || (new Date(c.changed) <= dateRange.end && new Date(c.changed) >= dateRange.start) // moved to PAUSED during the date range
          || (new Date(c.changed) > dateRange.end && new Date(c.start) < dateRange.end) // move to PAUSED after, but there is a chance that it was ACTIVE during the date range
        ).map(c => c.campaign_id);
        if (!campaignsToReport.length) {
          return [];
        }

        res = await Promise.all(campaignsToReport.map(async campaign => {
          return await this.request(`campaigns/${campaign}/stats`, accessToken, 'stats', {
            breakdown: 'ad', // TODO we can dynamically change the breakdown depends on fields
            granularity: 'DAY', // TODO we can dynamically change the granularity if date is not requested
            start_time: start,
            end_time: end,
            fields: subsetFields(coreMetrics.concat(conversionMetrics), config.fields).join(',')
          })
        }));

        return this.buildData(res);
      // lifetime - in campaign level
      case 'stats_geo':
      case 'stats_gender':
      case 'stats_age_bucket':
        // find relevant campaigns - ACTIVE campaigns only
        campaignsToReport = campaigns.filter(c => !c.changed).map(c => c.campaign_id);
        if (!campaignsToReport.length) {
          return [];
        }

        res = await Promise.all(campaignsToReport.map(async campaign => {
          return await this.request(`campaigns/${campaign}/stats`, accessToken, 'stats', {
            // breakdown: 'ad',
            granularity: 'LIFETIME',
            ...breakdownFields[config.type],
            fields: subsetFields(breakdownMetrics, config.fields).join(',')
          })
        }));

        return config.type === 'stats_geo' ? this.buildDataGeoLifetime(res) : this.buildDataLifetime(res);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(profile: ProfileObj) {
    const adAccounts = profile.adAccounts;
    if (!adAccounts) {
      return {};
    }

    const configs = adAccounts.map(a => ({ad_account: a.id}));

    const reports = {};
    snapchatTypes.forEach(t => reports[t] = configs);

    return reports;
  }
}
