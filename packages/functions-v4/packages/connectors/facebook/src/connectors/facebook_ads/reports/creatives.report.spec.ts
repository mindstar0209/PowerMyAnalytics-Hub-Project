import {DataResponse, PaginationComplexResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {DateRange} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {testConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report.extend-spec';
import {setupFirebaseTestEnvironment} from '@pma-functions/core/src/firebase.extend-spec';
import {FacebookAdsAccount} from '../../../facebook.account';
import {FacebookAdsConnector} from '../facebook_ads.connector';
import {FacebookAdsCreativesReport} from './creatives.report';
import {FacebookAdsReportDataConfig} from '../constants';
import {FacebookAdsAPIClient} from '../../../api/facebook.api';
import {FacebookAdsAuth} from '../../../auth/facebook.auth';
import {dataFromFile} from '@pma/shared/utils/files/dataFromFile';
import path from 'path';

describe('FacebookAdsCreativesReport', () => {
  const account = {id: '123456', accounts: [{id: '456'}]} as unknown as FacebookAdsAccount;

  let report: FacebookAdsCreativesReport;
  let dateRange: DateRange;
  let config: FacebookAdsReportDataConfig;
  let data: any[];

  beforeEach(() => {
    report = new FacebookAdsCreativesReport();
    dateRange = {start: new Date('2021-04-27'), end: new Date('2022-04-27')};
    config = {type: 'creatives', account: account.id};
    data = dataFromFile(path.resolve(__dirname, 'test-assets/creatives.json'));
  });

  it('should get the correct queries', async () => {
    const queries = report.queries(account as any);

    expect(queries).toEqual([{account: '456'}]);
  });

  it('should get empty queries', async () => {
    const queries = report.queries({...account, accounts: []} as any);

    expect(queries).toEqual([]);
  });

  function setupMockReport(func: CallableFunction) {
    class MockFacebookAdsAPIClient {
      async adCreatives(...args: any[]) {
        return func(...args);
      }
    }

    const api = new MockFacebookAdsAPIClient() as unknown as FacebookAdsAPIClient;
    jest.spyOn(FacebookAdsAuth, 'getClient').mockImplementation(() => api);
    return jest.spyOn(api, 'adCreatives');
  }

  const testEnvironment = setupFirebaseTestEnvironment();
  testConnectorReport(
    account,
    new FacebookAdsConnector(testEnvironment.database, testEnvironment.firestore, testEnvironment.auth),
    new FacebookAdsCreativesReport(),
    () => setupMockReport(() => data),
    undefined
  );

  it('should get an empty report', async () => {
    setupMockReport(() => new DataResponse([]));

    const res = await report.report(account, dateRange, config);

    expect(res).toEqual(new DataResponse([]));
  });

  it('should get expected data', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.creative_id).toEqual('6520708309552');
    expect(ad.title).toEqual('We Love 😍🔥');
    expect(ad.body).toEqual(
      'Step into the spotlight with our latest masterpiece - the diva exclusive metallic dress 🤩🔥 Shop now and shine!'
    );
    expect(ad.image_hash).toEqual('736b3ede8f4961e0fa7e6210fb17d0b4');
    expect(ad.link_to_post).toEqual('https://www.facebook.com/172562649462106/posts/317372217771529/');
    expect(ad.destination_url).toEqual('https://www.divaboutiqueonline.com/');
  });

  it('should get image_hash from object story video data', async () => {
    const modifiedData = (data as any).data[0];
    delete modifiedData.image_hash;
    delete modifiedData.asset_feed_spec;
    modifiedData['object_story_spec'] = {video_data: {image_hash: '42'}};
    setupMockReport(() => ({data: [modifiedData]}));

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.image_hash).toEqual('42');
  });

  it('should get image_hash from object story link data', async () => {
    const modifiedData = (data as any).data[0];
    delete modifiedData.image_hash;
    delete modifiedData.asset_feed_spec;
    modifiedData['object_story_spec'] = {link_data: {child_attachments: [{image_hash: '42'}]}};
    setupMockReport(() => ({data: [modifiedData]}));

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.image_hash).toEqual('42');
  });

  it('should get image_hash from asset feed images data', async () => {
    const modifiedData = (data as any).data[0];
    delete modifiedData.image_hash;
    delete modifiedData.object_story_spec;
    modifiedData['asset_feed_spec'] = {images: [{hash: '42'}]};
    setupMockReport(() => ({data: [modifiedData]}));

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.image_hash).toEqual('42');
  });

  it('should get image_hash from asset feed videos data', async () => {
    const modifiedData = (data as any).data[0];
    delete modifiedData.image_hash;
    delete modifiedData.object_story_spec;
    modifiedData['asset_feed_spec'] = {videos: [{thumbnail_url: '42'}]};
    setupMockReport(() => ({data: [modifiedData]}));

    const res = await report.report(account, dateRange, config);
    const ad = res.data[0];

    expect(res.data.length).toBeGreaterThan(0);
    expect(ad.image_url_old).toEqual('42');
  });

  it('should not contain deleted fields', async () => {
    setupMockReport(() => data);

    const res = await report.report(account, dateRange, config);

    res.data.forEach((row: DataResponse) => {
      expect(row).not.toHaveProperty('id');
    });
  });

  it('should pass extras', async () => {
    const extras = [new PaginationComplexResponse({after: 'next-page-2'})];

    const reportSpyOn = setupMockReport(() => new DataResponse([], extras));

    const res = await report.report(account, dateRange, {...config, page: {after: 'next-page'}});

    expect(reportSpyOn).toHaveBeenCalledWith('123456', expect.any(Array), {limit: 500}, 'next-page');

    expect(res).toEqual(new DataResponse([], extras));
  });
});
