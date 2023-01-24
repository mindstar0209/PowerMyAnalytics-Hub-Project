import fetch from 'node-fetch';
import {CSV2JSON} from '../../utils/csv/csv-parser';
import {sql} from '../../services';
import * as functions from 'firebase-functions';

const GOOGLE_BASE_URL = 'https://developers.google.com';

export async function updateGoogleAdsGeotargets() {
  const documentationReq = await fetch(GOOGLE_BASE_URL + '/google-ads/api/reference/data/geotargets?hl=en');
  const documentation = await documentationReq.text();

  const matches = documentation.match(/href="(.*\.csv)"/g) as [string];

  const latest = GOOGLE_BASE_URL + matches[0].slice('href="'.length, -1);

  const csvReq = await fetch(latest);
  const geotargets = CSV2JSON(await csvReq.text());

  const types = ['City', 'Country', 'Region', 'State', 'Province', 'Postal Code'];
  for (const type of types) {
    let tLower = type.toLowerCase().split(' ').join('_');
    tLower = tLower === 'state' || tLower === 'province' ? 'region' : tLower;
    const tId = tLower + '_id';
    const name = type === 'Postal Code' ? 'Canonical Name' : 'Name';
    const targets = geotargets
      .filter(t => t['Target Type'] === type)
      .map(t => ({
        [tId]: t['Criteria ID'],
        [tLower]: t[name],
        countryCode: t['Country Code'],
      }));
    await sql.insert('google_ads_geotargets_' + tLower, targets);
  }

  console.log('Update done');
}

export const cronUpdateGoogleAdsGeotargets = functions.pubsub.schedule('0 0 * * *').onRun(updateGoogleAdsGeotargets);
